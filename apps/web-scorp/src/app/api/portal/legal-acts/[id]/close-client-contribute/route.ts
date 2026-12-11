import { NextResponse } from "next/server";
import { getLegalActApiUser } from "@/lib/legal-acts/legal-act-api-auth";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import { legalActClientContributeMeta } from "@/lib/legal-acts/legal-act-client-contribute-meta";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const act = await scorpDb.procedureAct.findUnique({ where: { id } });
  if (!act) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canAccessProcedureAct(user, act))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const now = new Date();
  const updated = await scorpDb.procedureAct.update({
    where: { id },
    data: {
      clientContributeClosedAt: now,
      clientInviteToken: null,
      clientInviteExpiresAt: null,
      updatedByUserId: user.id,
    },
  });

  return NextResponse.json({
    ok: true,
    closedAt: now.toISOString(),
    ...legalActClientContributeMeta(updated),
  });
}