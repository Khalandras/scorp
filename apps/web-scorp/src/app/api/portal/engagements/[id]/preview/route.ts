import { NextResponse } from "next/server";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { renderEngagementHtmlForParams } from "@/lib/engagements/engagement-db";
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

  let body: { params?: Record<string, unknown> } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const merged = {
    ...(row.paramsJson as Record<string, unknown>),
    ...(body.params ?? {}),
  };
  const html = await renderEngagementHtmlForParams(row.templateId, merged, {
    userId: user.id,
    engagementId: row.id,
    embedPreview: true,
  });

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}