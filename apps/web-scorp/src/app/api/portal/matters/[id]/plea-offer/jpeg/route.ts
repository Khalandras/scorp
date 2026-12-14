import { NextResponse } from "next/server";
import { appendMatterAudit } from "@/lib/matters/matter-audit";
import { generatePleaOfferJpeg } from "@/lib/matters/plea-offer-render";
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
  const out = await generatePleaOfferJpeg(id, baseUrl, user.id);
  if ("error" in out) {
    const status = out.error === "not_found" ? 404 : 503;
    return NextResponse.json({ error: out.error }, { status });
  }
  await appendMatterAudit(id, user.id, "export.plea_offer", { exportId: out.exportId });
  return NextResponse.json(out);
}