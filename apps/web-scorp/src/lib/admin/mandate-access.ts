import type { MatterAccessUser } from "@/lib/matter-access";
import { canViewAllMatters } from "@/lib/matter-access";
import { hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";

export function canGenerateAdminMandates(user: MatterAccessUser): boolean {
  if (user.khandralasModerator || user.isCeo) return true;
  return hasMinRole(user.siteRole, SiteRole.MANAGER) || canViewAllMatters(user);
}