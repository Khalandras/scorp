import { NextResponse } from "next/server";
import { appendMatterAudit } from "@/lib/matters/matter-audit";
import { generateEvidenceRollJpeg } from "@/lib/matters/evidence-roll-render";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { scorpRequestPublicBaseUrl } from "@/lib/scorp-public-url";
import { SiteRole } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const baseUrl = scorpRequestPublicBaseUrl(request);
  const out = await generateEvidenceRollJpeg(id, baseUrl, user.id);
  if ("error" in out) {
    return NextResponse.json({ error: out.error }, { status: 404 });
  }
  await appendMatterAudit(id, user.id, "export.evidence_roll", { exportId: out.exportId });
  return NextResponse.json(out);
}