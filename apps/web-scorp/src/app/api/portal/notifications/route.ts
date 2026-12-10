import { NextResponse } from "next/server";
import { listUnreadNotifications } from "@/lib/portal/notifications";
import { requireUser } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET() {
  const { user } = await requireUser();
  const items = await listUnreadNotifications(user.id, 50);
  const unreadCount = await scorpDb.portalNotification.count({
    where: { userId: user.id, readAt: null },
  });
  return NextResponse.json({
    items: items.map((n) => ({
      id: n.id,
      kind: n.kind,
      title: n.title,
      body: n.body,
      href: n.href,
      createdAt: n.createdAt.toISOString(),
    })),
    unreadCount,
  });
}