import { NextResponse } from "next/server";
import { listMatterParticipants, upsertClientPrincipal } from "@/lib/matters/matter-participants";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { MatterParticipantRole, SiteRole, scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const participants = await listMatterParticipants(id);
  return NextResponse.json({ participants });
}

const postSchema = z.object({
  action: z.literal("seed-client-principal"),
  clientRecordId: z.string(),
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
  const participant = await upsertClientPrincipal(id, parsed.data.clientRecordId);
  return NextResponse.json({ participant });
}

export async function DELETE(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const participantId = new URL(request.url).searchParams.get("participantId");
  if (!participantId) return NextResponse.json({ error: "missing_id" }, { status: 400 });
  const row = await listMatterParticipants(id).then((rows) => rows.find((r) => r.id === participantId));
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (row.role === MatterParticipantRole.CLIENT_PRINCIPAL) {
    return NextResponse.json({ error: "protected_role" }, { status: 400 });
  }
  await scorpDb.matterParticipant.delete({ where: { id: participantId } });
  return NextResponse.json({ ok: true });
}