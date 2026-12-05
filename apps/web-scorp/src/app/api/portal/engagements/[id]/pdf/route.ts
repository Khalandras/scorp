import { NextResponse } from "next/server";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { generateEngagementRevision } from "@/lib/engagements/engagement-db";
import { scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "html" ? "html" : "pdf";
  const force = url.searchParams.get("force") === "1";

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !canEditEngagement(user, row)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (!row.organizationId) {
    return NextResponse.json({ error: "organization_required" }, { status: 409 });
  }

  const result = await generateEngagementRevision({
    engagement: row,
    userId: user.id,
    force,
    format,
  });

  if (result.kind === "html") {
    return new NextResponse(result.html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  if (result.kind === "unchanged") {
    return NextResponse.json({ unchanged: true, version: result.lastVersion }, { status: 200 });
  }

  const filename = `${row.templateId}-${row.id.slice(0, 8)}-v${result.revision.version}.pdf`;
  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Engagement-Revision": String(result.revision.version),
    },
  });
}