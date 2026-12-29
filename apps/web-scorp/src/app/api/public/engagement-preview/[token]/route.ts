import { NextResponse } from "next/server";
import { isEngagementPreviewInviteActive } from "@/lib/engagements/engagement-preview-invite";
import { renderEngagementHtmlForParams } from "@/lib/engagements/engagement-db";
import { scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ token: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  const { token } = await ctx.params;
  if (!token || token.length < 16) {
    return new NextResponse(null, { status: 404 });
  }

  const invite = await scorpDb.clientEngagementPreviewInvite.findUnique({
    where: { token },
    include: {
      engagement: {
        select: {
          templateId: true,
          paramsJson: true,
          updatedAt: true,
          status: true,
        },
      },
    },
  });

  if (!invite?.engagement || !isEngagementPreviewInviteActive(invite)) {
    return new NextResponse(null, { status: 404 });
  }

  const isDraft =
    invite.engagement.status === "DRAFT" || invite.engagement.status === "NEGOTIATING";

  const html = await renderEngagementHtmlForParams(
    invite.engagement.templateId,
    invite.engagement.paramsJson as Record<string, unknown>,
    {
      engagementId: invite.engagementId,
      embedPreview: true,
      hideHud: true,
      draftWatermark: isDraft,
    },
  );

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Engagement-Updated-At": invite.engagement.updatedAt.toISOString(),
    },
  });
}