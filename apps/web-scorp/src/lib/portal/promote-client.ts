import { ProfileStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";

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