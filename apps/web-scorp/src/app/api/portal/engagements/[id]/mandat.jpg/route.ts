import { NextResponse } from "next/server";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { loadLatestEngagementMandatMedia } from "@/lib/engagements/serve-engagement-mandat-jpeg";
import { scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !canEditEngagement(user, row)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const media = await loadLatestEngagementMandatMedia(id);
  if (!media) return NextResponse.json({ error: "not_found" }, { status: 404 });

  return new NextResponse(new Uint8Array(media.data), {
    status: 200,
    headers: {
      "Content-Type": media.mimeType,
      "Content-Disposition": `inline; filename="${media.filename}"`,
      "Cache-Control": "private, max-age=300",
      "X-Engagement-Revision": String(media.version),
    },
  });
}