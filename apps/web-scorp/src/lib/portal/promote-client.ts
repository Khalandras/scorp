import { ProfileStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";
import { syncOrgPortalAccessForUser } from "@/lib/portal/sync-org-portal-access";

export async function promoteClientIfNeeded(userId: string): Promise<void> {
  const user = await scorpDb.user.findUnique({ where: { id: userId } });
  if (!user) return;
  if (user.siteRole === SiteRole.VISITOR) {
    await scorpDb.user.update({
      where: { id: userId },
      data: { siteRole: SiteRole.CLIENT },
    });
  }
  await scorpDb.userProfile.updateMany({
    where: { userId },
    data: { profileStatus: ProfileStatus.ACTIVE },
  });
}

/** Claims / self-service org : promo client classique. Dirigeant org : utiliser syncOrgPortalAccessForUser. */
export async function promoteClientOrOrgPortalAccess(
  userId: string,
  opts?: { orgRole?: import("@khalandras/db-scorp").OrgRole; becameActive?: boolean },
): Promise<void> {
  if (opts?.orgRole) {
    await syncOrgPortalAccessForUser(userId, opts);
    return;
  }
  await promoteClientIfNeeded(userId);
}