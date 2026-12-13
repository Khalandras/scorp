import { NextResponse } from "next/server";
import {
  engagementPreviewInviteExpiry,
  newEngagementPreviewInviteToken,
  publicEngagementMandatPreviewUrl,
} from "@/lib/engagements/engagement-preview-invite";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { scorpRequestPublicBaseUrl } from "@/lib/scorp-public-url";
import { scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !canEditEngagement(user, row)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (!row.organizationId) {
    return NextResponse.json({ error: "organization_required" }, { status: 409 });
  }

  const now = new Date();
  await scorpDb.clientEngagementPreviewInvite.updateMany({
    where: { engagementId: id, revokedAt: null },
    data: { revokedAt: now },
  });

  const token = newEngagementPreviewInviteToken();
  await scorpDb.clientEngagementPreviewInvite.create({
    data: {
      engagementId: id,
      token,
      expiresAt: engagementPreviewInviteExpiry(now),
      createdByUserId: user.id,
    },
  });

  const baseUrl = scorpRequestPublicBaseUrl(request);
  const url = publicEngagementMandatPreviewUrl(token, baseUrl);
  return NextResponse.json({ url, token, expiresAt: engagementPreviewInviteExpiry(now).toISOString() });
}