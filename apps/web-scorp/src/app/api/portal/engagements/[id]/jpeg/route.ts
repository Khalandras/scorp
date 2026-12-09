import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { postEngagementRevisionResponse } from "@/lib/engagements/post-engagement-revision";
import { scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !canEditEngagement(user, row)) {
    return new Response(JSON.stringify({ error: "not_found" }), { status: 404 });
  }

  return postEngagementRevisionResponse(row, user.id, { format: "jpeg", force });
}