import { NextResponse } from "next/server";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  await scorpDb.matterUserFavorite.upsert({
    where: { userId_matterId: { userId: user.id, matterId: id } },
    create: { userId: user.id, matterId: id },
    update: {},
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  await scorpDb.matterUserFavorite.deleteMany({
    where: { userId: user.id, matterId: id },
  });
  return NextResponse.json({ ok: true });
}