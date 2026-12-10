import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { acknowledgeModerationLog } from "@/lib/portal/ack-moderation-log";
import { scorpDb } from "@khalandras/db-scorp";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id || session.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const result = await acknowledgeModerationLog(id, user);
  if ("error" in result) {
    const status = result.error === "forbidden" ? 403 : 404;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json({ ok: true });
}