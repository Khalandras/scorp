import type { ClientOrgContext, ActiveOrgMembership } from "@/lib/org/client-org-context";
import { hasOrgGrant, type OrgGrants } from "@/lib/org/grants";

export function canReadOrgMatters(grants: OrgGrants): boolean {
  return (
    hasOrgGrant(grants, "matters:read_org_broad") ||
    hasOrgGrant(grants, "matters:read_org_restricted")
  );
}

export function orgMembershipsWithMatterRead(ctx: ClientOrgContext): ActiveOrgMembership[] {
  return ctx.memberships.filter((m) => m.status === "ACTIVE" && canReadOrgMatters(m.grants));
}

export function resolveOrgScope(
  ctx: ClientOrgContext,
  orgId?: string | null,
): ActiveOrgMembership | undefined {
  const eligible = orgMembershipsWithMatterRead(ctx);
  if (eligible.length === 0) return undefined;
  if (orgId) {
    const picked = eligible.find((m) => m.organizationId === orgId);
    return picked;
  }
  return eligible[0];
}

export function assertOrgIdAllowed(ctx: ClientOrgContext, orgId: string): boolean {
  return orgMembershipsWithMatterRead(ctx).some((m) => m.organizationId === orgId);
}