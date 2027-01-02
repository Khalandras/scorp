import { NextResponse } from "next/server";
import { getInboxApiUser } from "@/lib/inbox/api-auth";
import { buildPortalNotificationsSummary } from "@/lib/portal/portal-notifications-summary";

export async function GET() {
  const auth = await getInboxApiUser();
  if ("error" in auth) return auth.error;
  if (auth.user.isBanned) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const summary = await buildPortalNotificationsSummary(auth.user);
  return NextResponse.json(summary, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
