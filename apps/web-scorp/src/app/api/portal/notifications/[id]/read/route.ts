import { NextResponse } from "next/server";
import { markNotificationRead } from "@/lib/portal/notifications";
import { requireUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  const { id } = await ctx.params;
  const row = await markNotificationRead(id, user.id);
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}