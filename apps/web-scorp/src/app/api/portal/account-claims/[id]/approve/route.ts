import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { approveAccountClaimRequest } from "@/lib/portal/account-claims";
import { canReviewAccountClaims } from "@/lib/portal/claim-review-access";
import { scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";

type RouteCtx = { params: Promise<{ id: string }> };

const bodySchema = z.object({ resolutionNote: z.string().max(2000).optional() });

export async function POST(request: Request, ctx: RouteCtx) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || !canReviewAccountClaims(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { id } = await ctx.params;
  const result = await approveAccountClaimRequest(id, user.id, parsed.data.resolutionNote);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}