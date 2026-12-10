import { scorpDb } from "@khalandras/db-scorp";

export async function createPortalNotification(input: {
  userId: string;
  kind: string;
  title: string;
  body?: string;
  href?: string;
}) {
  return scorpDb.portalNotification.create({
    data: {
      userId: input.userId,
      kind: input.kind,
      title: input.title,
      body: input.body ?? null,
      href: input.href ?? null,
    },
  });
}

export async function listUnreadNotifications(userId: string, limit = 40) {
  return scorpDb.portalNotification.findMany({
    where: { userId, readAt: null },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function markNotificationRead(id: string, userId: string) {
  const row = await scorpDb.portalNotification.findFirst({ where: { id, userId } });
  if (!row) return null;
  return scorpDb.portalNotification.update({
    where: { id },
    data: { readAt: new Date() },
  });
}

export async function markAllNotificationsRead(userId: string) {
  await scorpDb.portalNotification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}