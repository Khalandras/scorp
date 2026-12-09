import { hasMinRole } from "@/lib/site-role";
import { SiteRole, type User } from "@khalandras/db-scorp";

export function canReviewAccountClaims(user: Pick<User, "siteRole" | "isCeo" | "khandralasModerator">): boolean {
  return user.isCeo || user.khandralasModerator || hasMinRole(user.siteRole, SiteRole.MANAGER);
}