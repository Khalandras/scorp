import { NextResponse } from "next/server";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { readScorpMedia, scorpMediaRelativeFromStorageKey } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ id: string; v: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { portalPdfForbidden } = await import("@/lib/portal/pdf-portal-guard");
  if (portalPdfForbidden(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id, v } = await ctx.params;
  const version = Number.parseInt(v, 10);
  if (!Number.isFinite(version) || version < 1) {
    return NextResponse.json({ error: "invalid_version" }, { status: 400 });
  }

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !canEditEngagement(user, row)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const rev = await scorpDb.clientEngagementRevision.findUnique({
    where: { engagementId_version: { engagementId: id, version } },
  });
  if (!rev) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const relative = scorpMediaRelativeFromStorageKey(rev.pdfStorageKey);
  const media = await readScorpMedia(relative);
  if (!media) return NextResponse.json({ error: "file_missing" }, { status: 404 });

  const isJpeg = relative.toLowerCase().endsWith(".jpg");
  const contentType = isJpeg ? "image/jpeg" : "application/pdf";
  const ext = isJpeg ? "jpg" : "pdf";
  const filename = `${row.templateId}-${id.slice(0, 8)}-v${version}.${ext}`;
  return new NextResponse(new Uint8Array(media.data), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}