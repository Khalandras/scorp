import { canCreateContractOnOrg } from "@/lib/contracts/org-access";
import { isContractsStaff } from "@/lib/contracts/access";
import { loadClientOrgContext, type ClientOrgContext } from "@/lib/org/client-org-context";
import { memberHasB2bLeadership } from "@/lib/org/org-leadership";
import {
  InterOrgAgreementStatus,
  type EmployerOrganizationStatus,
  type InterOrgAgreement,
  type User,
  scorpDb,
} from "@khalandras/db-scorp";

type OrgRef = {
  id: string;
  ownerUserId: string | null;
  createdByUserId: string;
  status: EmployerOrganizationStatus;
};

export type InterOrgAgreementViewRef = Pick<
  InterOrgAgreement,
  "authorOrgId" | "counterpartyOrgId" | "status" | "counterpartySharedAt"
>;

function leadershipOnOrg(
  user: Pick<User, "id">,
  org: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (org.ownerUserId === user.id) return true;
  if (ctx) return memberHasB2bLeadership(ctx, org.id);
  return false;
}

function canViewAsAuthorParty(
  user: Pick<User, "id" | "siteRole">,
  agreement: Pick<InterOrgAgreement, "authorOrgId">,
  authorOrg: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (authorOrg.id !== agreement.authorOrgId) return false;
  if (canCreateContractOnOrg(user, authorOrg, ctx)) return true;
  return leadershipOnOrg(user, authorOrg, ctx);
}

function canViewAsCounterpartyParty(
  user: Pick<User, "id" | "siteRole">,
  agreement: Pick<InterOrgAgreement, "counterpartyOrgId">,
  counterpartyOrg: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (counterpartyOrg.id !== agreement.counterpartyOrgId) return false;
  if (canCreateContractOnOrg(user, counterpartyOrg, ctx)) return true;
  return leadershipOnOrg(user, counterpartyOrg, ctx);
}

export function counterpartyCanViewAgreementContent(
  agreement: Pick<InterOrgAgreement, "status" | "counterpartySharedAt">,
): boolean {
  if (agreement.status !== InterOrgAgreementStatus.DRAFT) return true;
  return agreement.counterpartySharedAt != null;
}

export function canViewInterOrgAgreement(
  user: Pick<User, "id" | "siteRole">,
  agreement: InterOrgAgreementViewRef,
  authorOrg: OrgRef,
  counterpartyOrg: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (isContractsStaff(user)) return true;
  if (canViewAsAuthorParty(user, agreement, authorOrg, ctx)) return true;
  if (!canViewAsCounterpartyParty(user, agreement, counterpartyOrg, ctx)) return false;
  return counterpartyCanViewAgreementContent(agreement);
}

export function canEditInterOrgDraft(
  user: Pick<User, "id" | "siteRole">,
  authorOrg: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (canCreateContractOnOrg(user, authorOrg as OrgRef & { status: "ACTIVE" }, ctx)) return true;
  if (ctx && memberHasB2bLeadership(ctx, authorOrg.id)) return true;
  return false;
}

export async function canEditInterOrgDraftAsync(
  user: Pick<User, "id" | "siteRole">,
  authorOrg: OrgRef,
): Promise<boolean> {
  const ctx = await loadClientOrgContext(user.id);
  return canEditInterOrgDraft(user, authorOrg, ctx);
}

export async function canViewInterOrgAgreementAsync(
  user: Pick<User, "id" | "siteRole">,
  agreement: InterOrgAgreementViewRef,
  authorOrg: OrgRef,
  counterpartyOrg: OrgRef,
): Promise<boolean> {
  const ctx = await loadClientOrgContext(user.id);
  return canViewInterOrgAgreement(user, agreement, authorOrg, counterpartyOrg, ctx);
}

/** Utilisateur côté B (pas rédacteur A), pour UI lecture seule. */
export function isB2bCounterpartyViewer(
  user: Pick<User, "id" | "siteRole">,
  agreement: Pick<InterOrgAgreement, "authorOrgId" | "counterpartyOrgId">,
  authorOrg: OrgRef,
  counterpartyOrg: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (isContractsStaff(user)) return false;
  if (canViewAsAuthorParty(user, agreement, authorOrg, ctx)) return false;
  return canViewAsCounterpartyParty(user, agreement, counterpartyOrg, ctx);
}

/** Rédacteur A d'un brouillon peut parcourir le catalogue B approuvé pour cet accord. */
export async function canPickCounterpartyCatalog(
  user: Pick<User, "id" | "siteRole">,
  agreementId: string,
  counterpartyOrgId: string,
): Promise<boolean> {
  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id: agreementId },
    include: {
      authorOrg: { select: { id: true, ownerUserId: true, createdByUserId: true, status: true } },
    },
  });
  if (!row) return false;
  if (row.counterpartyOrgId !== counterpartyOrgId) return false;
  if (isContractsStaff(user)) return true;
  const ctx = await loadClientOrgContext(user.id);
  if (!canEditInterOrgDraft(user, row.authorOrg, ctx)) return false;
  return true;
}

export async function isB2bCounterpartyViewerAsync(
  user: Pick<User, "id" | "siteRole">,
  agreement: Pick<InterOrgAgreement, "authorOrgId" | "counterpartyOrgId">,
  authorOrg: OrgRef,
  counterpartyOrg: OrgRef,
): Promise<boolean> {
  const ctx = await loadClientOrgContext(user.id);
  return isB2bCounterpartyViewer(user, agreement, authorOrg, counterpartyOrg, ctx);
}

export function canActAsCounterparty(
  user: Pick<User, "id" | "siteRole">,
  counterpartyOrg: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (isContractsStaff(user)) return true;
  if (leadershipOnOrg(user, counterpartyOrg, ctx)) return true;
  if (!counterpartyOrg.ownerUserId && counterpartyOrg.createdByUserId === user.id) return true;
  return false;
}

export function counterpartyCanAccept(org: Pick<OrgRef, "ownerUserId">): boolean {
  return Boolean(org.ownerUserId);
}

export function counterpartyUserCanAccept(
  user: Pick<User, "id">,
  org: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (!org.ownerUserId) return false;
  return leadershipOnOrg(user, org, ctx);
}