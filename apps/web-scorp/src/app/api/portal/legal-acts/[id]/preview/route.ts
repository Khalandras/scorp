import { NextResponse } from "next/server";
import { getLegalActApiUser } from "@/lib/legal-acts/legal-act-api-auth";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { enrichParamsWithActContext, renderProcedureActHtml } from "@/lib/legal-acts/legal-act-render";
import { matterAttorneySignatureSection } from "@/lib/matters/matter-jpeg-export";
import { ProcedureActStatus, scorpDb } from "@khalandras/db-scorp";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const act = await scorpDb.procedureAct.findUnique({
    where: { id },
    include: { matter: { select: { number: true, title: true } } },
  });
  if (!act) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canAccessProcedureAct(user, act))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: { params?: Record<string, unknown> } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const bodyRecipient = body.params?.recipientLabel;
  let params = mergeLegalActParams(act.templateKey, {
    ...(act.paramsJson as Record<string, unknown>),
    ...(body.params ?? {}),
  });
  params = enrichParamsWithActContext(params, act);
  if (bodyRecipient !== undefined && bodyRecipient !== null) {
    params.recipientLabel = String(bodyRecipient);
  } else if (!params.recipientLabel && act.recipientLabel) {
    params.recipientLabel = act.recipientLabel;
  }

  const sig = await matterAttorneySignatureSection(user.id);
  const html = renderProcedureActHtml({
    templateKey: act.templateKey,
    params,
    attorneySignatureHtml: sig,
    actTitle: act.title,
    isDraftPreview: act.status !== ProcedureActStatus.FINAL,
  });

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}