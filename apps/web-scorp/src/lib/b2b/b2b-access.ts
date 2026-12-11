import { canCreateContractOnOrg } from "@/lib/contracts/org-access";
import { isContractsStaff } from "@/lib/contracts/access";
import { loadClientOrgContext, type ClientOrgContext } from "@/lib/org/client-org-context";
import { memberHasB2bLeadership } from "@/lib/org/org-leadership";
import type { EmployerOrganizationStatus, InterOrgAgreement, User } from "@khalandras/db-scorp";

type OrgRef = {
  id: string;
  ownerUserId: string | null;
  createdByUserId: string;
  status: EmployerOrganizationStatus;
};

function leadershipOnOrg(
  user: Pick<User, "id">,
  org: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (org.ownerUserId === user.id) return true;
  if (ctx) return memberHasB2bLeadership(ctx, org.id);
  return false;
}

export function canViewInterOrgAgreement(
  user: Pick<User, "id" | "siteRole">,
  agreement: Pick<InterOrgAgreement, "authorOrgId" | "counterpartyOrgId">,
  authorOrg: OrgRef,
  counterpartyOrg: OrgRef,
  ctx?: ClientOrgContext,
): boolean {
  if (isContractsStaff(user)) return true;
  if (canCreateContractOnOrg(user, authorOrg, ctx)) return true;
  if (canCreateContractOnOrg(user, counterpartyOrg, ctx)) return true;
  if (authorOrg.id === agreement.authorOrgId && leadershipOnOrg(user, authorOrg, ctx)) return true;
  if (counterpartyOrg.id === agreement.counterpartyOrgId && leadershipOnOrg(user, counterpartyOrg, ctx))
    return true;
  return false;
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
  agreement: Pick<InterOrgAgreement, "authorOrgId" | "counterpartyOrgId">,
  authorOrg: OrgRef,
  counterpartyOrg: OrgRef,
): Promise<boolean> {
  const ctx = await loadClientOrgContext(user.id);
  return canViewInterOrgAgreement(user, agreement, authorOrg, counterpartyOrg, ctx);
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