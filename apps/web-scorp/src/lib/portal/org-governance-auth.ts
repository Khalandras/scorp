import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { canManageOrgMembersForOrg } from "@/lib/org/org-leadership";
import { hasMinRole } from "@/lib/session";
import { scorpDb, SiteRole, type User } from "@khalandras/db-scorp";

export function isCabinetOrgGovernanceGlobal(
  user: Pick<User, "siteRole" | "isCeo" | "khandralasModerator">,
): boolean {
  return (
    user.isCeo ||
    user.khandralasModerator ||
    hasMinRole(user.siteRole, SiteRole.MANAGER)
  );
}

export async function canManageOrgGovernance(
  user: Pick<User, "id" | "siteRole" | "isCeo" | "khandralasModerator">,
  organizationId: string,
): Promise<boolean> {
  if (isCabinetOrgGovernanceGlobal(user)) return true;

  const org = await scorpDb.employerOrganization.findUnique({
    where: { id: organizationId },
    select: { ownerUserId: true },
  });
  if (org?.ownerUserId === user.id) return true;

  const ctx = await loadClientOrgContext(user.id);
  return canManageOrgMembersForOrg(ctx, organizationId);
}