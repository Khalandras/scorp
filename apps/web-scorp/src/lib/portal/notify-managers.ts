import { createPortalNotification } from "@/lib/portal/notifications";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function notifyManagers(input: {
  kind: string;
  title: string;
  body?: string;
  href?: string;
}) {
  const managers = await scorpDb.user.findMany({
    where: {
      OR: [
        { siteRole: { in: [SiteRole.MANAGER, SiteRole.CEO] } },
        { isCeo: true },
        { khandralasModerator: true },
      ],
    },
    select: { id: true },
    take: 40,
  });
  for (const m of managers) {
    await createPortalNotification({ userId: m.id, ...input });
  }
}