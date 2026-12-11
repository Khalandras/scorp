import type { EmployerOrganization, SiteRole, User } from "@khalandras/db-scorp";
import { loadClientOrgContext, membershipForOrg, type ClientOrgContext } from "@/lib/org/client-org-context";
import { hasOrgGrant } from "@/lib/org/grants";
import { hasOrgLeadershipForOrg } from "@/lib/org/org-leadership";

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

type OrgPick = Pick<EmployerOrganization, "id" | "ownerUserId" | "createdByUserId">;

export function canEditEmployerOrg(
  user: Pick<User, "id" | "siteRole">,
  org: OrgPick,
  ctx?: ClientOrgContext,
): boolean {
  if (isContractsStaff(user)) return true;
  if (org.ownerUserId === user.id) return true;
  if (ctx && org.id && hasOrgLeadershipForOrg(ctx, org.id)) return true;
  return false;
}

export async function canEditEmployerOrgAsync(
  user: Pick<User, "id" | "siteRole">,
  org: OrgPick,
): Promise<boolean> {
  const ctx = await loadClientOrgContext(user.id);
  return canEditEmployerOrg(user, org, ctx);
}

/** Création de contrat sur une org : staff, owner, créateur sans patron, ou grants write org. */
export function canCreateContractOnOrg(
  user: Pick<User, "id" | "siteRole">,
  org: Pick<EmployerOrganization, "id" | "ownerUserId" | "createdByUserId" | "status">,
  ctx?: ClientOrgContext,
): boolean {
  if (org.status !== "ACTIVE") return false;
  if (isContractsStaff(user)) return true;
  if (org.ownerUserId === user.id) return true;
  if (!org.ownerUserId && org.createdByUserId === user.id) return true;
  if (ctx && org.id) {
    const m = membershipForOrg(ctx, org.id);
    if (m && hasOrgGrant(m.grants, "contracts:write_org")) return true;
    if (hasOrgLeadershipForOrg(ctx, org.id)) return true;
  }
  return false;
}

export async function canCreateContractOnOrgAsync(
  user: Pick<User, "id" | "siteRole">,
  org: Pick<EmployerOrganization, "id" | "ownerUserId" | "createdByUserId" | "status">,
): Promise<boolean> {
  const ctx = await loadClientOrgContext(user.id);
  return canCreateContractOnOrg(user, org, ctx);
}

export function contractOwnerUserIdForOrg(
  org: Pick<EmployerOrganization, "ownerUserId" | "createdByUserId">,
): string {
  return org.ownerUserId ?? org.createdByUserId;
}