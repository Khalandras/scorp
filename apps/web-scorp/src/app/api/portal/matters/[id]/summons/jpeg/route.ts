import { NextResponse } from "next/server";
import { appendMatterAudit } from "@/lib/matters/matter-audit";
import { generateSummonsJpeg } from "@/lib/matters/summons-render";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { scorpRequestPublicBaseUrl } from "@/lib/scorp-public-url";
import { SiteRole } from "@khalandras/db-scorp";
import { z } from "zod";

const bodySchema = z.object({
  recipientName: z.string().min(1).max(200),
  subject: z.string().min(1).max(500),
  deadlineDays: z.number().int().min(1).max(365),
  consequences: z.string().min(1).max(2000),
});

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const baseUrl = scorpRequestPublicBaseUrl(request);
  const out = await generateSummonsJpeg(id, baseUrl, user.id, parsed.data);
  if ("error" in out) {
    return NextResponse.json({ error: out.error }, { status: 404 });
  }
  await appendMatterAudit(id, user.id, "export.summons", { exportId: out.exportId });
  return NextResponse.json(out);
}