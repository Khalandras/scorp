import { NextResponse } from "next/server";
import { assertMatterAccess, isStaffMatterUser } from "@/lib/matter-access";
import { requireUser } from "@/lib/session";

const PRESENCE_TTL_MS = 30_000;
const store = new Map<string, { userId: string; at: number }>();

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!isStaffMatterUser(user)) return NextResponse.json({ viewers: [] });
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const now = Date.now();
  const viewers = [...store.entries()]
    .filter(([key, v]) => key.startsWith(`${id}:`) && now - v.at < PRESENCE_TTL_MS)
    .map(([, v]) => v.userId);
  return NextResponse.json({ viewers });
}

export async function POST(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!isStaffMatterUser(user)) return NextResponse.json({ ok: true });
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  store.set(`${id}:${user.id}`, { userId: user.id, at: Date.now() });
  return NextResponse.json({ ok: true });
}