import { NextResponse } from "next/server";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const notes = await scorpDb.matterInternalNote.findMany({
    where: { matterId: id },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    include: { author: { include: { profile: true } } },
  });
  return NextResponse.json({ notes });
}

const postSchema = z.object({
  content: z.string().min(1).max(12000),
  pinned: z.boolean().optional(),
});

export async function POST(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const parsed = postSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const note = await scorpDb.matterInternalNote.create({
    data: {
      matterId: id,
      authorUserId: user.id,
      content: parsed.data.content,
      pinned: parsed.data.pinned ?? false,
    },
  });
  return NextResponse.json({ note });
}