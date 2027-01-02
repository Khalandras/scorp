import { NextResponse } from "next/server";
import { ProcedureActStatus, scorpDb } from "@khalandras/db-scorp";
import { notifyClientActAuthor } from "@/lib/legal-acts/client-act-alerts";
import { clientActState, isClientOriginAct } from "@/lib/legal-acts/client-act-state";
import { getLegalActApiUser } from "@/lib/legal-acts/legal-act-api-auth";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";

/** Rend la main au client, avec un motif qu'il pourra lire. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const act = await scorpDb.procedureAct.findUnique({ where: { id } });
  if (!act) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canAccessProcedureAct(user, act))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!isClientOriginAct(act) || clientActState(act) !== "submitted") {
    return NextResponse.json({ error: "not_submitted" }, { status: 409 });
  }

  const body = (await request.json().catch(() => null)) as { note?: unknown } | null;
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";
  if (!note) return NextResponse.json({ error: "missing_note" }, { status: 400 });

  const res = await scorpDb.procedureAct.updateMany({
    where: { id, status: ProcedureActStatus.DRAFT, clientContributeClosedAt: { not: null } },
    data: {
      clientContributeClosedAt: null,
      paramsJson: { ...(act.paramsJson as Record<string, unknown>), clientReturnNote: note } as object,
      updatedByUserId: user.id,
    },
  });
  if (res.count !== 1) return NextResponse.json({ error: "not_submitted" }, { status: 409 });
  await notifyClientActAuthor(act, "returned");
  return NextResponse.json({ ok: true });
}
