import type { EmployerOrganization, SiteRole, User } from "@khalandras/db-scorp";

const roleRank: Record<SiteRole, number> = {
  VISITOR: 0,
  CLIENT: 1,
  ASSISTANT: 2,
  MANAGER: 3,
  CEO: 4,
};

function isContractsStaff(user: Pick<User, "siteRole">): boolean {
  return roleRank[user.siteRole] >= roleRank.ASSISTANT;
}

export function canEditEmployerOrg(
  user: Pick<User, "id" | "siteRole">,
  org: Pick<EmployerOrganization, "ownerUserId" | "createdByUserId">,
): boolean {
  if (isContractsStaff(user)) return true;
  if (org.ownerUserId === user.id) return true;
  return false;
}

/** Création de contrat sur une org : staff, owner, ou créateur tant que pas de patron. */
export function canCreateContractOnOrg(
  user: Pick<User, "id" | "siteRole">,
  org: Pick<EmployerOrganization, "ownerUserId" | "createdByUserId" | "status">,
): boolean {
  if (org.status !== "ACTIVE") return false;
  if (isContractsStaff(user)) return true;
  if (org.ownerUserId === user.id) return true;
  if (!org.ownerUserId && org.createdByUserId === user.id) return true;
  return false;
}

export function contractOwnerUserIdForOrg(
  org: Pick<EmployerOrganization, "ownerUserId" | "createdByUserId">,
): string {
  return org.ownerUserId ?? org.createdByUserId;
}