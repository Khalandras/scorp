import type { OrgRole } from "@khalandras/db-scorp";
import { membershipForOrg, type ClientOrgContext } from "@/lib/org/client-org-context";
import { hasOrgGrant, type OrgGrants } from "@/lib/org/grants";

const LEADERSHIP_ROLES = new Set<OrgRole>(["CEO", "CO_OWNER"]);

export function isLeadershipOrgRole(orgRole: OrgRole): boolean {
  return LEADERSHIP_ROLES.has(orgRole);
}

export function hasOrgLeadershipForOrg(ctx: ClientOrgContext, organizationId: string): boolean {
  const m = membershipForOrg(ctx, organizationId);
  if (!m) return false;
  return isLeadershipOrgRole(m.orgRole);
}

export function canManageOrgMembersForOrg(ctx: ClientOrgContext, organizationId: string): boolean {
  const m = membershipForOrg(ctx, organizationId);
  if (!m) return false;
  return hasOrgGrant(m.grants, "org:manage_members");
}

export function memberHasContractWriteOnOrg(ctx: ClientOrgContext, organizationId: string): boolean {
  const m = membershipForOrg(ctx, organizationId);
  if (!m) return false;
  return hasOrgGrant(m.grants, "contracts:write_org");
}

export function memberHasB2bLeadership(ctx: ClientOrgContext, organizationId: string): boolean {
  return hasOrgLeadershipForOrg(ctx, organizationId);
}

export function grantsAllowOrgEdit(grants: OrgGrants): boolean {
  return hasOrgGrant(grants, "org:manage_members") || hasOrgGrant(grants, "contracts:finalize_org");
}