import { NextResponse } from "next/server";
import { appendMatterAudit } from "@/lib/matters/matter-audit";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { EvidenceCustodyStatus, scorpDb, SiteRole } from "@khalandras/db-scorp";
import { z } from "zod";

const patchSchema = z.object({
  custodyStatus: z.nativeEnum(EvidenceCustodyStatus),
  originNote: z.string().max(2000).optional(),
});

type Ctx = { params: Promise<{ id: string; attachmentId: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id, attachmentId } = await ctx.params;
  await assertMatterAccess(user, id);
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const updated = await scorpDb.policeReportAttachment.updateMany({
    where: { id: attachmentId, matterId: id },
    data: {
      custodyStatus: parsed.data.custodyStatus,
      originNote: parsed.data.originNote,
      verifiedByUserId: user.id,
      verifiedAt: new Date(),
    },
  });
  if (updated.count === 0) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await appendMatterAudit(id, user.id, "evidence.custody", { attachmentId, status: parsed.data.custodyStatus });
  return NextResponse.json({ ok: true });
}