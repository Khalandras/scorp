import { NextResponse } from "next/server";
import { notifyClientActAuthor } from "@/lib/legal-acts/client-act-alerts";
import { getLegalActApiUser } from "@/lib/legal-acts/legal-act-api-auth";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import { publishProcedureActJpeg } from "@/lib/legal-acts/publish-procedure-act";
import { scorpRequestPublicBaseUrl } from "@/lib/scorp-public-url";
import { scorpDb } from "@khalandras/db-scorp";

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

  const baseUrl = scorpRequestPublicBaseUrl(request);

  const result = await publishProcedureActJpeg(user, id, baseUrl);
  if ("error" in result) {
    const status = result.error === "not_found" ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  await notifyClientActAuthor(act, "published");
  return NextResponse.json(result);
}