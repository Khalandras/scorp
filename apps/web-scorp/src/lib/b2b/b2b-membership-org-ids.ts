import type { ClientOrgContext } from "@/lib/org/client-org-context";
import { hasOrgGrant } from "@/lib/org/grants";
import { hasOrgLeadershipForOrg } from "@/lib/org/org-leadership";

/** Orgs où le membre peut voir et agir sur les conventions (titulaire, co-patron, grants contrats). */
export function orgIdsWithB2bPortalAccess(ctx: ClientOrgContext): string[] {
  const ids = new Set<string>();
  for (const m of ctx.memberships) {
    if (m.status !== "ACTIVE") continue;
    if (hasOrgLeadershipForOrg(ctx, m.organizationId)) {
      ids.add(m.organizationId);
      continue;
    }
    if (
      hasOrgGrant(m.grants, "contracts:write_org") ||
      hasOrgGrant(m.grants, "contracts:read_org")
    ) {
      ids.add(m.organizationId);
    }
  }
  return [...ids];
}