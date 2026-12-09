import { isContractsStaff } from "@/lib/contracts/access";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { canManageOrgMembersForOrg } from "@/lib/org/org-leadership";
import type { User } from "@khalandras/db-scorp";

export async function canManageOrgGovernance(
  user: Pick<User, "id" | "siteRole">,
  organizationId: string,
): Promise<boolean> {
  if (isContractsStaff(user)) return true;
  const ctx = await loadClientOrgContext(user.id);
  return canManageOrgMembersForOrg(ctx, organizationId);
}