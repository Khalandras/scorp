import { NextResponse } from "next/server";
import { markAllNotificationsRead } from "@/lib/portal/notifications";
import { requireUser } from "@/lib/session";

export async function POST() {
  const { user } = await requireUser();
  await markAllNotificationsRead(user.id);
  return NextResponse.json({ ok: true });
}