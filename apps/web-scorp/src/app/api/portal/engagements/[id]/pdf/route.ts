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
  const formatParam = url.searchParams.get("format");
  const format =
    formatParam === "html" ? "html" : formatParam === "pdf" ? "pdf" : "jpeg";
  const force = url.searchParams.get("force") === "1";

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !canEditEngagement(user, row)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (!row.organizationId) {
    return NextResponse.json({ error: "organization_required" }, { status: 409 });
  }

  if (format === "pdf") {
    return NextResponse.json({ error: "format_retired" }, { status: 410 });
  }

  try {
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
      const last = await scorpDb.clientEngagementRevision.findFirst({
        where: { engagementId: row.id },
        orderBy: { version: "desc" },
      });
      return NextResponse.json({
        unchanged: true,
        version: result.lastVersion,
        jpegUrl: last
          ? `/api/portal/engagements/${encodeURIComponent(row.id)}/revisions/${last.version}/jpeg`
          : null,
      });
    }

    return NextResponse.json({
      version: result.revision.version,
      jpegUrl: result.jpegUrl,
    });
  } catch {
    return NextResponse.json({ error: "generation_failed" }, { status: 500 });
  }
}