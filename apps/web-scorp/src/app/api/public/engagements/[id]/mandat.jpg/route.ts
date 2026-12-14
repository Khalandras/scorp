import { NextResponse } from "next/server";
import { loadLatestEngagementMandatMedia } from "@/lib/engagements/serve-engagement-mandat-jpeg";
import { ClientEngagementStatus, scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const row = await scorpDb.clientEngagement.findUnique({
    where: { id },
    select: { status: true, finalizedAt: true },
  });
  if (!row || row.status !== ClientEngagementStatus.FINAL) {
    return new NextResponse(null, { status: 404 });
  }

  const media = await loadLatestEngagementMandatMedia(id);
  if (!media) return new NextResponse(null, { status: 404 });

  const etag = row.finalizedAt?.toISOString() ?? String(media.version);
  return new NextResponse(new Uint8Array(media.data), {
    status: 200,
    headers: {
      "Content-Type": media.mimeType,
      "Content-Disposition": 'inline; filename="mandat.jpg"',
      "Cache-Control": "public, max-age=300",
      ETag: `"${etag}-mandat-v${media.version}"`,
    },
  });
}