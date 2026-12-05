import { canCreateContractOnOrg } from "@/lib/contracts/org-access";
import { isContractsStaff } from "@/lib/contracts/access";
import type { EmployerOrganizationStatus, InterOrgAgreement, User } from "@khalandras/db-scorp";

type OrgRef = {
  id: string;
  ownerUserId: string | null;
  createdByUserId: string;
  status: EmployerOrganizationStatus;
};

export function canViewInterOrgAgreement(
  user: Pick<User, "id" | "siteRole">,
  agreement: Pick<InterOrgAgreement, "authorOrgId" | "counterpartyOrgId">,
  authorOrg: OrgRef,
  counterpartyOrg: OrgRef,
): boolean {
  if (isContractsStaff(user)) return true;
  if (canCreateContractOnOrg(user, authorOrg)) return true;
  if (canCreateContractOnOrg(user, counterpartyOrg)) return true;
  if (authorOrg.id === agreement.authorOrgId && authorOrg.ownerUserId === user.id) return true;
  if (counterpartyOrg.id === agreement.counterpartyOrgId && counterpartyOrg.ownerUserId === user.id)
    return true;
  return false;
}

export function canEditInterOrgDraft(
  user: Pick<User, "id" | "siteRole">,
  authorOrg: OrgRef,
): boolean {
  return canCreateContractOnOrg(user, authorOrg as OrgRef & { status: "ACTIVE" });
}

export function canActAsCounterparty(
  user: Pick<User, "id" | "siteRole">,
  counterpartyOrg: OrgRef,
): boolean {
  if (isContractsStaff(user)) return true;
  if (counterpartyOrg.ownerUserId === user.id) return true;
  if (!counterpartyOrg.ownerUserId && counterpartyOrg.createdByUserId === user.id) return true;
  return false;
}

export function counterpartyCanAccept(org: Pick<OrgRef, "ownerUserId">): boolean {
  return Boolean(org.ownerUserId);
}