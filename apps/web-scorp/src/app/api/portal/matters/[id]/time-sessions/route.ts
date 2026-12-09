import { NextResponse } from "next/server";
import {
  closeMatterTimeSession,
  getOpenTimeSessionForUser,
  startMatterTimeSession,
} from "@/lib/matters/matter-time-sessions";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { MatterTimeSessionKind, SiteRole } from "@khalandras/db-scorp";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const open = await getOpenTimeSessionForUser(user.id);
  if (open?.matterId !== id) return NextResponse.json({ session: null });
  return NextResponse.json({ session: open });
}

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    kind: z.nativeEnum(MatterTimeSessionKind),
    nightEmergency: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("close"),
    sessionId: z.string(),
    summary: z.string().max(2000).optional(),
  }),
]);

export async function POST(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const parsed = postSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  if (parsed.data.action === "start") {
    try {
      const session = await startMatterTimeSession({
        matterId: id,
        userId: user.id,
        kind: parsed.data.kind,
        nightEmergency: parsed.data.nightEmergency,
      });
      return NextResponse.json({ session });
    } catch {
      return NextResponse.json({ error: "session_already_open" }, { status: 409 });
    }
  }
  const session = await closeMatterTimeSession({
    matterId: id,
    sessionId: parsed.data.sessionId,
    userId: user.id,
    summary: parsed.data.summary,
    createdById: user.id,
  });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ session });
}