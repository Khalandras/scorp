import { scorpDb } from "@khalandras/db-scorp";

export type PortalUserSuggestRow = {
  id: string;
  displayName: string;
  loginUsername: string | null;
  discordUsername: string | null;
  siteRole: string;
  clientRecordId: string | null;
  clientRecordLabel: string | null;
};

export async function searchPortalUsers(q: string, take = 20): Promise<PortalUserSuggestRow[]> {
  const needle = q.trim();
  if (needle.length < 1) return [];

  const users = await scorpDb.user.findMany({
    where: {
      isBanned: false,
      OR: [
        { loginUsername: { contains: needle, mode: "insensitive" } },
        { discordUsername: { contains: needle, mode: "insensitive" } },
        { discordId: { contains: needle, mode: "insensitive" } },
        { profile: { displayName: { contains: needle, mode: "insensitive" } } },
        {
          clientRecordsLinked: {
            some: { displayName: { contains: needle, mode: "insensitive" } },
          },
        },
      ],
    },
    take,
    orderBy: { profile: { displayName: "asc" } },
    select: {
      id: true,
      loginUsername: true,
      discordUsername: true,
      siteRole: true,
      profile: { select: { displayName: true } },
      clientRecordsLinked: { select: { id: true, displayName: true }, take: 1 },
    },
  });

  return users.map((u) => ({
    id: u.id,
    displayName: u.profile?.displayName ?? u.discordUsername ?? u.loginUsername ?? u.id,
    loginUsername: u.loginUsername,
    discordUsername: u.discordUsername,
    siteRole: u.siteRole,
    clientRecordId: u.clientRecordsLinked[0]?.id ?? null,
    clientRecordLabel: u.clientRecordsLinked[0]?.displayName ?? null,
  }));
}