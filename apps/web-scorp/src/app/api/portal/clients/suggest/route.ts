import { NextResponse } from "next/server";
import { isStaffMatterUser } from "@/lib/matter-access";
import { requireUser } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(req: Request) {
  const { user } = await requireUser();
  if (!isStaffMatterUser(user)) {
    return NextResponse.json({ items: [] }, { status: 403 });
  }
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }
  const items = await scorpDb.clientRecord.findMany({
    where: { displayName: { contains: q, mode: "insensitive" } },
    take: 8,
    orderBy: { displayName: "asc" },
    select: { id: true, displayName: true },
  });
  return NextResponse.json({ items });
}