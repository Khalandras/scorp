import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function listMatterStaffOptions() {
  const users = await scorpDb.user.findMany({
    where: {
      isBanned: false,
      OR: [
        { siteRole: { in: [SiteRole.ASSISTANT, SiteRole.MANAGER, SiteRole.CEO] } },
        { isCeo: true },
        { khandralasModerator: true },
      ],
    },
    include: { profile: true },
    orderBy: { profile: { displayName: "asc" } },
  });

  return users.map((u) => ({
    id: u.id,
    label: u.profile?.displayName?.trim() || u.discordUsername || u.id,
  }));
}
