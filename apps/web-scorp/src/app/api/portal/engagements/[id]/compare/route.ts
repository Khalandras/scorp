import { NextResponse } from "next/server";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { diffEngagementParamsSnapshots } from "@/lib/engagements/revision-diff";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const engagement = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!engagement || !canEditEngagement(user, engagement)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const from = Number.parseInt(url.searchParams.get("from") ?? "", 10);
  const to = Number.parseInt(url.searchParams.get("to") ?? "", 10);
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    return NextResponse.json({ error: "invalid_versions" }, { status: 400 });
  }

  const revs = await scorpDb.clientEngagementRevision.findMany({
    where: { engagementId: id, version: { in: [from, to] } },
  });
  const a = revs.find((r) => r.version === from);
  const b = revs.find((r) => r.version === to);
  if (!a || !b) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const lines = diffEngagementParamsSnapshots(
    a.paramsSnapshotJson as Record<string, unknown>,
    b.paramsSnapshotJson as Record<string, unknown>,
  );

  return NextResponse.json({ from, to, lines });
}