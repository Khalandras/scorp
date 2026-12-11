import { NextResponse } from "next/server";
import { parseClientContributeBody } from "@/lib/legal-acts/legal-act-client-contribute-schemas";
import { mergeClientContributionParams } from "@/lib/legal-acts/legal-act-client-scope";
import { isClientContributeInviteActive } from "@/lib/legal-acts/legal-act-client-invite";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { appendMatterAudit } from "@/lib/matters/matter-audit";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ token: string }> };

async function loadActByToken(token: string) {
  if (!token || token.length < 16) return null;
  return scorpDb.procedureAct.findFirst({
    where: { clientInviteToken: token },
  });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const { token } = await ctx.params;
  const act = await loadActByToken(token);
  if (!act || !isClientContributeInviteActive(act)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  let patch: Record<string, unknown>;
  try {
    patch = parseClientContributeBody(act.templateKey, body);
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "empty_body" }, { status: 400 });
  }

  const current = mergeLegalActParams(act.templateKey, act.paramsJson as Record<string, unknown>);
  let merged: Record<string, unknown>;
  try {
    merged = mergeClientContributionParams(act.templateKey, current as Record<string, unknown>, patch);
  } catch {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const now = new Date();
  await scorpDb.procedureAct.update({
    where: { id: act.id },
    data: {
      paramsJson: merged as object,
      clientInviteLastAt: now,
    },
  });

  if (act.matterId) {
    await appendMatterAudit(act.matterId, null, "procedure_act.client_contribute", {
      actId: act.id,
      templateKey: act.templateKey,
      keys: Object.keys(patch),
    });
  }

  return NextResponse.json({ ok: true, savedAt: now.toISOString() });
}