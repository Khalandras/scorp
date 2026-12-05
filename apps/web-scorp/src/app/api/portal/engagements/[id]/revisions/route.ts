import { NextResponse } from "next/server";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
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

  const revisions = await scorpDb.clientEngagementRevision.findMany({
    where: { engagementId: id },
    orderBy: { version: "desc" },
    select: {
      id: true,
      version: true,
      paramsHash: true,
      pdfSha256: true,
      generatedAt: true,
      generatedByUserId: true,
    },
  });

  return NextResponse.json({ revisions });
}