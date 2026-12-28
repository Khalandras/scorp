import type { Prisma } from "@khalandras/db-scorp";
import { applyOrgsToB2bParams, sumSelectedOfferings, type SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";
import { formatB2bEnrichmentBlocks } from "@/lib/b2b/b2b-enrichment-blocks";
import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";
import type { InterOrgActivationMode, InterOrgCabinetVisaPolicy } from "@khalandras/db-scorp";

export const b2bOrgSelect = {
  id: true,
  legalName: true,
  displayName: true,
  representativeName: true,
  defaultSectorId: true,
  ownerUserId: true,
  createdByUserId: true,
  status: true,
  ibanPro: true,
} as const;

const orgSelect = b2bOrgSelect;

export type B2bOrgParty = Prisma.EmployerOrganizationGetPayload<{ select: typeof orgSelect }>;

export function enrichB2bAgreementParams(
  sectorId: string,
  partyA: B2bOrgParty,
  partyB: B2bOrgParty,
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