import {
  InterOrgActivationMode,
  InterOrgAgreementStatus,
  InterOrgCabinetVisaPolicy,
  InterOrgCabinetVisaStatus,
  PortalInviteKind,
  PortalInviteStatus,
  type Prisma,
  type User,
  scorpDb,
} from "@khalandras/db-scorp";
import { getB2bTemplate, resolveB2bParams } from "@/lib/contracts/b2b/b2b-agreement-registry";
import {
  applyOrgsToB2bParams,
  sumSelectedOfferings,
  normalizeOfferingKind,
  type SelectedOfferingLine,
} from "@/lib/b2b/b2b-org-prefill";
import { formatB2bEnrichmentBlocks } from "@/lib/b2b/b2b-enrichment-blocks";
import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";
import { validateOfferingsForActivation } from "@/lib/b2b/b2b-activation-validation";
import { newB2bReference } from "@/lib/b2b/b2b-reference";
import {
  canActAsCounterparty,
  canEditInterOrgDraft,
  counterpartyUserCanAccept,
} from "@/lib/b2b/b2b-access";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { hashPortalInviteToken, newPortalInviteToken, portalInviteExpiry } from "@/lib/portal-invite";
import { validateOfferingsForSend } from "@/lib/b2b/b2b-send-offerings-validation";
import { ensureScorpArbitrationArticle } from "@/lib/b2b/b2b-scorp-arbitration-clause";
import { isContractsStaff } from "@/lib/contracts/access";
import { logB2bCrmForAuthor, logB2bCrmForCounterparty } from "@/lib/b2b/b2b-crm-events";

const orgSelect = {
  id: true,
  legalName: true,
  displayName: true,
  representativeName: true,
  defaultSectorId: true,
  ownerUserId: true,
  createdByUserId: true,
  status: true,
} as const;

export type CreateDraftInput = {
  authorOrgId: string;
  counterpartyOrgId: string;
  payerOrgId: string;
  sectorId: string;
  templateId?: string;
  title?: string;
  params?: Record<string, unknown>;
  selectedOfferings?: SelectedOfferingLine[];
  customArticles?: B2bCustomArticle[];
  activationMode?: InterOrgActivationMode;
  cabinetVisaPolicy?: InterOrgCabinetVisaPolicy;
};

function parseArticles(json: unknown): B2bCustomArticle[] {
  if (!Array.isArray(json)) return [];
  return json as B2bCustomArticle[];
}

async function loadCatalogMap(lines: SelectedOfferingLine[]) {
  const offeringIds = lines
    .map((l) => {
      if (normalizeOfferingKind(l) !== "org_catalog") return null;
      return l.offeringId ?? l.id;
    })
    .filter((id): id is string => Boolean(id));
  const offerings =
    offeringIds.length > 0
      ? await scorpDb.orgServiceOffering.findMany({
          where: { id: { in: offeringIds } },
          select: { id: true, approvalStatus: true },
        })
      : [];
  return new Map(offerings.map((o) => [o.id, o]));
}

async function assertAuthorCanEditB2b(
  user: User,
  author: Prisma.EmployerOrganizationGetPayload<{ select: typeof orgSelect }> | null,
) {
  if (!author) throw new Error("forbidden");
  const ctx = await loadClientOrgContext(user.id);
  if (!canEditInterOrgDraft(user, author, ctx)) throw new Error("forbidden");
}

function assertPayer(authorOrgId: string, counterpartyOrgId: string, payerOrgId: string) {
  if (payerOrgId !== authorOrgId && payerOrgId !== counterpartyOrgId) {
    throw new Error("payer_invalid");
  }
  if (authorOrgId === counterpartyOrgId) {
    throw new Error("same_party");
  }
}

function enrichParams(
  sectorId: string,
  partyA: Prisma.EmployerOrganizationGetPayload<{ select: typeof orgSelect }>,
  partyB: Prisma.EmployerOrganizationGetPayload<{ select: typeof orgSelect }>,
  selected: SelectedOfferingLine[],
  articles: B2bCustomArticle[],
  params: Record<string, unknown>,
  meta: {
    activationMode: InterOrgActivationMode;
    cabinetVisaPolicy: InterOrgCabinetVisaPolicy;
    coPresentNote?: string | null;
    activatedAt?: Date | null;
  },
): Record<string, unknown> {
  let merged = applyOrgsToB2bParams(partyA, partyB, sectorId, params);
  const blocks = formatB2bEnrichmentBlocks({
    lines: selected,
    articles,
    partyALegalName: partyA.legalName ?? partyA.displayName,
    partyBLegalName: partyB.legalName ?? partyB.displayName,
    activationMode: meta.activationMode,
    cabinetVisaPolicy: meta.cabinetVisaPolicy,
    coPresentNote: meta.coPresentNote ?? undefined,
    activatedAt: meta.activatedAt,
  });
  const total = sumSelectedOfferings(selected);
  const modules = {
    ...(typeof merged.modules === "object" && merged.modules ? merged.modules : {}),
    remises: Number(merged.remisePercent ?? 0) > 0,
    inKind: Boolean(blocks.inKindBlock?.trim()),
    customArticles: Boolean(blocks.customArticlesBlock?.trim()),
    discountsDetail: Boolean(blocks.discountsBlock?.trim()),
    cabinetVisaRequired: meta.cabinetVisaPolicy === "REQUIRED_BEFORE_ACTIVE",
    coPresent:
      meta.activationMode === "CO_PRESENT_ATTEST" || meta.activationMode === "CO_PRESENT_DUAL",
    cabinetVisaOptional: meta.cabinetVisaPolicy === "OPTIONAL_AFTER",
    cabinetVisaNone: meta.cabinetVisaPolicy === "NONE",
  };
  merged = {
    ...merged,
    ...blocks,
    packageTotal: total,
    modules,
  };
  return merged;
}

export async function createInterOrgDraft(user: User, input: CreateDraftInput) {
  assertPayer(input.authorOrgId, input.counterpartyOrgId, input.payerOrgId);
  const templateId = input.templateId?.trim() || "convention_cadre";
  getB2bTemplate(templateId);

  const [author, counterparty] = await Promise.all([
    scorpDb.employerOrganization.findFirst({ where: { id: input.authorOrgId, status: "ACTIVE" }, select: orgSelect }),
    scorpDb.employerOrganization.findFirst({
      where: { id: input.counterpartyOrgId, status: "ACTIVE" },
      select: orgSelect,
    }),
  ]);
  if (!author || !counterparty) throw new Error("org_not_found");
  await assertAuthorCanEditB2b(user, author);

  const template = getB2bTemplate(templateId);
  const selected = input.selectedOfferings ?? [];
  const articles = ensureScorpArbitrationArticle(input.customArticles ?? []);
  if (!input.activationMode) throw new Error("activation_mode_required");
  const activationMode = input.activationMode;
  const cabinetVisaPolicy =
    input.cabinetVisaPolicy ??
    (activationMode === "ASYNC" ? "REQUIRED_BEFORE_ACTIVE" : "NONE");
  const params = enrichParams(
    input.sectorId,
    author,
    counterparty,
    selected,
    articles,
    input.params ?? template.defaultParams,
    { activationMode, cabinetVisaPolicy },
  );
  resolveB2bParams(templateId, params);

  const title =
    input.title?.trim() ||
    `Convention ${author.displayName} ↔ ${counterparty.displayName}`;

  return scorpDb.interOrgAgreement.create({
    data: {
      reference: newB2bReference(),
      templateId,
      title,
      authorOrgId: author.id,
      counterpartyOrgId: counterparty.id,
      payerOrgId: input.payerOrgId,
      sectorId: input.sectorId,
      status: InterOrgAgreementStatus.DRAFT,
      activationMode,
      cabinetVisaPolicy,
      paramsJson: params as Prisma.InputJsonValue,
      selectedOfferingsJson: selected as Prisma.InputJsonValue,
      customArticlesJson: articles as unknown as Prisma.InputJsonValue,
      createdByUserId: user.id,
    },
  });
}

export type UpdateInterOrgAgreementPatch = {
  payerOrgId?: string;
  sectorId?: string;
  params?: Record<string, unknown>;
  selectedOfferings?: SelectedOfferingLine[];
  customArticles?: B2bCustomArticle[];
  title?: string;
  activationMode?: "ASYNC" | "CO_PRESENT_ATTEST" | "CO_PRESENT_DUAL";
  cabinetVisaPolicy?: "NONE" | "OPTIONAL_AFTER" | "REQUIRED_BEFORE_ACTIVE";
  matterId?: string | null;
  counterpartyOrgId?: string;
};

export async function updateInterOrgAgreement(
  user: User,
  agreementId: string,
  patch: UpdateInterOrgAgreementPatch,
) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row) throw new Error("not_found");
  const isDraft = row.status === InterOrgAgreementStatus.DRAFT;
  const isActive = row.status === InterOrgAgreementStatus.ACTIVE;
  if (!isDraft && !isActive) throw new Error("not_editable");

  const author = await scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect });
  if (!author) throw new Error("forbidden");
  await assertAuthorCanEditB2b(user, author);

  let counterpartyOrgId = row.counterpartyOrgId;
  if (patch.counterpartyOrgId && patch.counterpartyOrgId !== row.counterpartyOrgId) {
    if (!isDraft) throw new Error("counterparty_locked");
    counterpartyOrgId = patch.counterpartyOrgId;
  }

  const counterparty = await scorpDb.employerOrganization.findFirst({
    where: { id: counterpartyOrgId, status: "ACTIVE" },
    select: orgSelect,
  });
  if (!counterparty) throw new Error("org_not_found");

  const payerOrgId = patch.payerOrgId ?? row.payerOrgId;
  assertPayer(row.authorOrgId, counterpartyOrgId, payerOrgId);
  const sectorId = patch.sectorId ?? row.sectorId;
  const selected =
    patch.selectedOfferings ?? (row.selectedOfferingsJson as SelectedOfferingLine[] | null) ?? [];
  const articles = ensureScorpArbitrationArticle(
    patch.customArticles ?? parseArticles(row.customArticlesJson),
  );

  let activationMode = row.activationMode;
  let cabinetVisaPolicy = row.cabinetVisaPolicy;
  if (isDraft) {
    activationMode = patch.activationMode ?? row.activationMode;
    cabinetVisaPolicy = patch.cabinetVisaPolicy ?? row.cabinetVisaPolicy;
  } else if ((patch.activationMode || patch.cabinetVisaPolicy) && !isContractsStaff(user)) {
    throw new Error("not_editable");
  } else if (isContractsStaff(user)) {
    if (patch.activationMode) activationMode = patch.activationMode;
    if (patch.cabinetVisaPolicy) cabinetVisaPolicy = patch.cabinetVisaPolicy;
  }

  const baseParams = { ...(row.paramsJson as Record<string, unknown>), ...(patch.params ?? {}) };
  const params = enrichParams(sectorId, author, counterparty, selected, articles, baseParams, {
    activationMode,
    cabinetVisaPolicy,
    coPresentNote: row.coPresentNote,
    activatedAt: row.activatedAt,
  });
  resolveB2bParams(row.templateId, params);

  let matterId: string | null | undefined = patch.matterId;
  if (matterId !== undefined && matterId !== null) {
    const matter = await scorpDb.matter.findUnique({ where: { id: matterId }, select: { id: true } });
    if (!matter) throw new Error("matter_not_found");
  }

  const updated = await scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      payerOrgId,
      sectorId,
      counterpartyOrgId,
      ...(isDraft ? { activationMode, cabinetVisaPolicy } : {}),
      ...(matterId !== undefined ? { matterId } : {}),
      paramsJson: params as Prisma.InputJsonValue,
      selectedOfferingsJson: selected as Prisma.InputJsonValue,
      customArticlesJson: articles as unknown as Prisma.InputJsonValue,
      title: patch.title?.trim() || row.title,
      updatedByUserId: user.id,
    },
  });

  if (isActive) {
    await moderationLogB2b(user.id, agreementId, "b2b_agreement_amended");
  }

  return updated;
}

/** @deprecated alias */
export async function updateInterOrgDraft(
  user: User,
  agreementId: string,
  patch: UpdateInterOrgAgreementPatch,
) {
  return updateInterOrgAgreement(user, agreementId, patch);
}

export async function duplicateInterOrgAgreement(user: User, sourceId: string) {
  const source = await scorpDb.interOrgAgreement.findUnique({ where: { id: sourceId } });
  if (!source) throw new Error("not_found");

  const author = await scorpDb.employerOrganization.findUnique({
    where: { id: source.authorOrgId },
    select: orgSelect,
  });
  if (!author) throw new Error("forbidden");
  await assertAuthorCanEditB2b(user, author);

  const articles = ensureScorpArbitrationArticle(parseArticles(source.customArticlesJson));
  const title = `Copie · ${source.title}`.slice(0, 200);

  return scorpDb.interOrgAgreement.create({
    data: {
      reference: newB2bReference(),
      templateId: source.templateId,
      title,
      authorOrgId: source.authorOrgId,
      counterpartyOrgId: source.authorOrgId,
      payerOrgId: source.payerOrgId,
      sectorId: source.sectorId,
      status: InterOrgAgreementStatus.DRAFT,
      activationMode: source.activationMode,
      cabinetVisaPolicy: source.cabinetVisaPolicy,
      paramsJson: source.paramsJson as Prisma.InputJsonValue,
      selectedOfferingsJson: source.selectedOfferingsJson as Prisma.InputJsonValue,
      customArticlesJson: articles as unknown as Prisma.InputJsonValue,
      createdByUserId: user.id,
    },
  });
}

export async function shareDraftWithCounterparty(user: User, agreementId: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.DRAFT) throw new Error("invalid_status");
  const author = await scorpDb.employerOrganization.findUnique({
    where: { id: row.authorOrgId },
    select: orgSelect,
  });
  if (!author) throw new Error("forbidden");
  await assertAuthorCanEditB2b(user, author);
  if (row.counterpartySharedAt) return row;

  const updated = await scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      counterpartySharedAt: new Date(),
      counterpartySharedByUserId: user.id,
      updatedByUserId: user.id,
    },
  });
  await logB2bCrmForCounterparty({
    authorUserId: user.id,
    counterpartyOrgId: updated.counterpartyOrgId,
    authorOrgId: updated.authorOrgId,
    agreementId: updated.id,
    reference: updated.reference,
    title: updated.title,
    summaryVerb: "Proposition B2B partagée",
  }).catch(() => undefined);
  await logB2bCrmForAuthor({
    authorUserId: user.id,
    authorOrgId: updated.authorOrgId,
    agreementId: updated.id,
    reference: updated.reference,
    title: updated.title,
    summary: "Proposition partagée avec la contrepartie",
  }).catch(() => undefined);
  return updated;
}

export async function sendToCounterparty(user: User, agreementId: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.DRAFT) throw new Error("invalid_status");
  if (row.activationMode !== "ASYNC") throw new Error("async_only");
  const author = await scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect });
  if (!author) throw new Error("forbidden");
  await assertAuthorCanEditB2b(user, author);

  const lines = (row.selectedOfferingsJson as SelectedOfferingLine[] | null) ?? [];
  const articles = parseArticles(row.customArticlesJson);
  const map = await loadCatalogMap(lines);
  const check = validateOfferingsForActivation("ASYNC", lines, map, articles);
  if (!check.ok) {
    throw new Error(check.error);
  }
  const legacy = validateOfferingsForSend(lines, map);
  if (!legacy.ok) {
    throw new Error(legacy.error);
  }

  const now = new Date();
  const updated = await scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      status: InterOrgAgreementStatus.PENDING_COUNTERPARTY,
      sentAt: now,
      counterpartySharedAt: row.counterpartySharedAt ?? now,
      counterpartySharedByUserId: row.counterpartySharedByUserId ?? user.id,
      updatedByUserId: user.id,
    },
  });
  await logB2bCrmForCounterparty({
    authorUserId: user.id,
    counterpartyOrgId: updated.counterpartyOrgId,
    authorOrgId: updated.authorOrgId,
    agreementId: updated.id,
    reference: updated.reference,
    title: updated.title,
    summaryVerb: "Contrat B2B envoyé pour acceptation",
  }).catch(() => undefined);
  return updated;
}

export async function acceptByCounterparty(user: User, agreementId: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.PENDING_COUNTERPARTY) throw new Error("invalid_status");

  const counterparty = await scorpDb.employerOrganization.findUnique({
    where: { id: row.counterpartyOrgId },
    select: orgSelect,
  });
  if (!counterparty) throw new Error("org_not_found");
  const ctx = await loadClientOrgContext(user.id);
  if (!canActAsCounterparty(user, counterparty, ctx)) throw new Error("forbidden");
  if (!counterpartyUserCanAccept(user, counterparty, ctx)) throw new Error("owner_required");

  return scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      status: InterOrgAgreementStatus.COUNTERPARTY_ACCEPTED,
      counterpartyAcceptedAt: new Date(),
      updatedByUserId: user.id,
    },
  });
}

export async function rejectByCounterparty(user: User, agreementId: string, note?: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.PENDING_COUNTERPARTY) throw new Error("invalid_status");

  const counterparty = await scorpDb.employerOrganization.findUnique({
    where: { id: row.counterpartyOrgId },
    select: orgSelect,
  });
  const ctx = await loadClientOrgContext(user.id);
  if (!counterparty || !canActAsCounterparty(user, counterparty, ctx)) throw new Error("forbidden");

  return scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      status: InterOrgAgreementStatus.REJECTED_BY_B,
      counterpartyRejectedAt: new Date(),
      cabinetDecisionNote: note?.trim() || null,
      updatedByUserId: user.id,
    },
  });
}

export async function submitToCabinet(user: User, agreementId: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.COUNTERPARTY_ACCEPTED) throw new Error("invalid_status");
  if (row.cabinetVisaPolicy !== "REQUIRED_BEFORE_ACTIVE") throw new Error("cabinet_not_required");

  const author = await scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect });
  const ctx = await loadClientOrgContext(user.id);
  if (!author || !canEditInterOrgDraft(user, author, ctx)) throw new Error("forbidden");

  return scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      status: InterOrgAgreementStatus.PENDING_CABINET,
      submittedToCabinetAt: new Date(),
      cabinetVisaStatus: InterOrgCabinetVisaStatus.PENDING,
      updatedByUserId: user.id,
    },
  });
}

async function refreshParamsForActivation(
  row: {
    templateId: string;
    sectorId: string;
    authorOrgId: string;
    counterpartyOrgId: string;
    paramsJson: unknown;
    selectedOfferingsJson: unknown;
    customArticlesJson: unknown;
    activationMode: InterOrgActivationMode;
    cabinetVisaPolicy: InterOrgCabinetVisaPolicy;
    coPresentNote: string | null;
  },
  activatedAt: Date,
) {
  const [author, counterparty] = await Promise.all([
    scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect }),
    scorpDb.employerOrganization.findUnique({ where: { id: row.counterpartyOrgId }, select: orgSelect }),
  ]);
  if (!author || !counterparty) throw new Error("org_not_found");
  const selected = (row.selectedOfferingsJson as SelectedOfferingLine[] | null) ?? [];
  const articles = parseArticles(row.customArticlesJson);
  const base = row.paramsJson as Record<string, unknown>;
  const params = enrichParams(row.sectorId, author, counterparty, selected, articles, base, {
    activationMode: row.activationMode,
    cabinetVisaPolicy: row.cabinetVisaPolicy,
    coPresentNote: row.coPresentNote,
    activatedAt,
  });
  resolveB2bParams(row.templateId, params);
  return params;
}

async function moderationLogB2b(
  userId: string,
  agreementId: string,
  action: string,
  detail?: string,
) {
  await scorpDb.moderationLog.create({
    data: {
      actorId: userId,
      action,
      payload: { agreementId, detail: detail?.slice(0, 2000) ?? null },
    },
  });
}

export async function activateCoPresentAttest(
  user: User,
  agreementId: string,
  input: { coPresentAttested: boolean; coPresentNote?: string },
) {
  if (!input.coPresentAttested) throw new Error("attestation_required");
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.DRAFT) throw new Error("invalid_status");
  if (row.activationMode !== "CO_PRESENT_ATTEST") throw new Error("wrong_mode");

  const author = await scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect });
  if (!author) throw new Error("forbidden");
  await assertAuthorCanEditB2b(user, author);

  const lines = (row.selectedOfferingsJson as SelectedOfferingLine[] | null) ?? [];
  const articles = parseArticles(row.customArticlesJson);
  const map = await loadCatalogMap(lines);
  const check = validateOfferingsForActivation(row.activationMode, lines, map, articles);
  if (!check.ok) throw new Error(check.error);

  const now = new Date();
  const params = await refreshParamsForActivation(
    {
      ...row,
      coPresentNote: input.coPresentNote?.trim() || row.coPresentNote,
    },
    now,
  );

  if (row.cabinetVisaPolicy === "REQUIRED_BEFORE_ACTIVE") {
    return scorpDb.interOrgAgreement.update({
      where: { id: agreementId },
      data: {
        paramsJson: params as Prisma.InputJsonValue,
        coPresentNote: input.coPresentNote?.trim() || null,
        partyAConfirmedAt: now,
        status: InterOrgAgreementStatus.PENDING_CABINET,
        submittedToCabinetAt: now,
        cabinetVisaStatus: InterOrgCabinetVisaStatus.PENDING,
        updatedByUserId: user.id,
      },
    });
  }

  const updated = await scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      paramsJson: params as Prisma.InputJsonValue,
      coPresentNote: input.coPresentNote?.trim() || null,
      partyAConfirmedAt: now,
      partyBConfirmedAt: now,
      activatedAt: now,
      status: InterOrgAgreementStatus.ACTIVE,
      updatedByUserId: user.id,
    },
  });
  await moderationLogB2b(user.id, agreementId, "b2b_co_present_attest", input.coPresentNote);
  return updated;
}

export async function activateCoPresentDualStart(
  user: User,
  agreementId: string,
  coPresentNote?: string,
) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.DRAFT) throw new Error("invalid_status");
  if (row.activationMode !== "CO_PRESENT_DUAL") throw new Error("wrong_mode");

  const author = await scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect });
  if (!author) throw new Error("forbidden");
  await assertAuthorCanEditB2b(user, author);

  const lines = (row.selectedOfferingsJson as SelectedOfferingLine[] | null) ?? [];
  const articles = parseArticles(row.customArticlesJson);
  const map = await loadCatalogMap(lines);
  const check = validateOfferingsForActivation(row.activationMode, lines, map, articles);
  if (!check.ok) throw new Error(check.error);

  const now = new Date();
  return scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      coPresentNote: coPresentNote?.trim() || null,
      partyAConfirmedAt: now,
      status: InterOrgAgreementStatus.PENDING_DUAL_SIGNATURE,
      updatedByUserId: user.id,
    },
  });
}

export async function confirmCoPresentPartyB(user: User, agreementId: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.PENDING_DUAL_SIGNATURE) throw new Error("invalid_status");
  if (row.activationMode !== "CO_PRESENT_DUAL") throw new Error("wrong_mode");

  const counterparty = await scorpDb.employerOrganization.findUnique({
    where: { id: row.counterpartyOrgId },
    select: orgSelect,
  });
  const ctx = await loadClientOrgContext(user.id);
  if (!counterparty || !canActAsCounterparty(user, counterparty, ctx)) throw new Error("forbidden");

  const now = new Date();
  const params = await refreshParamsForActivation(row, now);

  if (row.cabinetVisaPolicy === "REQUIRED_BEFORE_ACTIVE") {
    return scorpDb.interOrgAgreement.update({
      where: { id: agreementId },
      data: {
        paramsJson: params as Prisma.InputJsonValue,
        partyBConfirmedAt: now,
        status: InterOrgAgreementStatus.PENDING_CABINET,
        submittedToCabinetAt: now,
        cabinetVisaStatus: InterOrgCabinetVisaStatus.PENDING,
        updatedByUserId: user.id,
      },
    });
  }

  const updated = await scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      paramsJson: params as Prisma.InputJsonValue,
      partyBConfirmedAt: now,
      activatedAt: now,
      status: InterOrgAgreementStatus.ACTIVE,
      updatedByUserId: user.id,
    },
  });
  await moderationLogB2b(user.id, agreementId, "b2b_dual_confirmed");
  return updated;
}

export async function requestCabinetVisa(user: User, agreementId: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.ACTIVE) throw new Error("invalid_status");
  if (row.cabinetVisaPolicy !== "OPTIONAL_AFTER") throw new Error("visa_not_optional");
  if (row.cabinetVisaStatus === InterOrgCabinetVisaStatus.PENDING) throw new Error("already_pending");

  const author = await scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect });
  const counterparty = await scorpDb.employerOrganization.findUnique({
    where: { id: row.counterpartyOrgId },
    select: orgSelect,
  });
  if (!author || !counterparty) throw new Error("org_not_found");
  const ctx = await loadClientOrgContext(user.id);
  if (!canEditInterOrgDraft(user, author, ctx) && !canActAsCounterparty(user, counterparty, ctx)) {
    throw new Error("forbidden");
  }

  return scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: {
      cabinetVisaStatus: InterOrgCabinetVisaStatus.PENDING,
      submittedToCabinetAt: new Date(),
      updatedByUserId: user.id,
    },
  });
}

export async function cabinetApprove(staff: User, agreementId: string, note?: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  const now = new Date();
  const noteText = note?.trim() || null;

  if (row?.status === InterOrgAgreementStatus.PENDING_CABINET) {
    const params = row.activatedAt
      ? (row.paramsJson as Prisma.InputJsonValue)
      : ((await refreshParamsForActivation(row, now)) as Prisma.InputJsonValue);
    return scorpDb.interOrgAgreement.update({
      where: { id: agreementId },
      data: {
        status: InterOrgAgreementStatus.ACTIVE,
        paramsJson: params,
        activatedAt: row.activatedAt ?? now,
        cabinetDecidedAt: now,
        cabinetDecidedByUserId: staff.id,
        cabinetDecisionNote: noteText,
        cabinetVisaStatus: InterOrgCabinetVisaStatus.GRANTED,
        updatedByUserId: staff.id,
      },
    });
  }

  if (
    row?.status === InterOrgAgreementStatus.ACTIVE &&
    row.cabinetVisaStatus === InterOrgCabinetVisaStatus.PENDING
  ) {
    return scorpDb.interOrgAgreement.update({
      where: { id: agreementId },
      data: {
        cabinetDecidedAt: now,
        cabinetDecidedByUserId: staff.id,
        cabinetDecisionNote: noteText,
        cabinetVisaStatus: InterOrgCabinetVisaStatus.GRANTED,
        updatedByUserId: staff.id,
      },
    });
  }

  throw new Error("invalid_status");
}

export async function cabinetReject(staff: User, agreementId: string, note?: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  const now = new Date();
  const noteText = note?.trim() || null;

  if (row?.status === InterOrgAgreementStatus.PENDING_CABINET) {
    return scorpDb.interOrgAgreement.update({
      where: { id: agreementId },
      data: {
        status: InterOrgAgreementStatus.REJECTED_BY_CABINET,
        cabinetDecidedAt: now,
        cabinetDecidedByUserId: staff.id,
        cabinetDecisionNote: noteText,
        cabinetVisaStatus: InterOrgCabinetVisaStatus.DENIED,
        updatedByUserId: staff.id,
      },
    });
  }

  if (
    row?.status === InterOrgAgreementStatus.ACTIVE &&
    row.cabinetVisaStatus === InterOrgCabinetVisaStatus.PENDING
  ) {
    return scorpDb.interOrgAgreement.update({
      where: { id: agreementId },
      data: {
        cabinetDecidedAt: now,
        cabinetDecidedByUserId: staff.id,
        cabinetDecisionNote: noteText,
        cabinetVisaStatus: InterOrgCabinetVisaStatus.DENIED,
        updatedByUserId: staff.id,
      },
    });
  }

  throw new Error("invalid_status");
}

export async function cancelDraft(user: User, agreementId: string) {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row || row.status !== InterOrgAgreementStatus.DRAFT) throw new Error("invalid_status");
  const author = await scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect });
  if (!author) throw new Error("forbidden");
  await assertAuthorCanEditB2b(user, author);

  return scorpDb.interOrgAgreement.update({
    where: { id: agreementId },
    data: { status: InterOrgAgreementStatus.CANCELLED, updatedByUserId: user.id },
  });
}

export async function createB2bSignerInvite(
  user: User,
  agreementId: string,
  targetOrgId: string,
): Promise<{ inviteId: string; token: string }> {
  const row = await scorpDb.interOrgAgreement.findUnique({ where: { id: agreementId } });
  if (!row) throw new Error("not_found");
  if (
    row.status !== InterOrgAgreementStatus.DRAFT &&
    row.status !== InterOrgAgreementStatus.PENDING_COUNTERPARTY &&
    row.status !== InterOrgAgreementStatus.PENDING_DUAL_SIGNATURE
  ) {
    throw new Error("invalid_status");
  }
  if (targetOrgId !== row.counterpartyOrgId && targetOrgId !== row.authorOrgId) {
    throw new Error("target_org_invalid");
  }

  const author = await scorpDb.employerOrganization.findUnique({ where: { id: row.authorOrgId }, select: orgSelect });
  if (!author) throw new Error("forbidden");
  await assertAuthorCanEditB2b(user, author);

  const token = newPortalInviteToken();
  const invite = await scorpDb.portalInvite.create({
    data: {
      kind: PortalInviteKind.ORG_B2B_SIGNER,
      tokenHash: hashPortalInviteToken(token),
      status: PortalInviteStatus.ACTIVE,
      employerOrgId: targetOrgId,
      interOrgAgreementId: agreementId,
      metadataJson: {
        targetOrgId,
        interOrgAgreementId: agreementId,
        redirectPath: `/portal/conventions/${agreementId}`,
      },
      expiresAt: portalInviteExpiry(),
      createdByUserId: user.id,
    },
  });

  return { inviteId: invite.id, token };
}