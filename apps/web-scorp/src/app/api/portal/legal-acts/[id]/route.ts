import { NextResponse } from "next/server";
import { clearClientActAlerts } from "@/lib/legal-acts/client-act-alerts";
import { getLegalActApiUser } from "@/lib/legal-acts/legal-act-api-auth";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { prefillParamsFromMatter } from "@/lib/legal-acts/prefill-from-matter";
import { applyMatterPrefill } from "@/lib/legal-acts/apply-matter-prefill";
import { isClientOriginAct } from "@/lib/legal-acts/client-act-state";
import { assertMatterAccess, canViewAllMatters } from "@/lib/matter-access";
import { legalActClientContributeMeta } from "@/lib/legal-acts/legal-act-client-contribute-meta";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const act = await scorpDb.procedureAct.findUnique({ where: { id } });
  if (!act) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canAccessProcedureAct(user, act))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    act: {
      ...act,
      params: mergeLegalActParams(act.templateKey, act.paramsJson as Record<string, unknown>),
    },
    clientContribute: legalActClientContributeMeta(act),
  });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const act = await scorpDb.procedureAct.findUnique({ where: { id } });
  if (!act) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canAccessProcedureAct(user, act))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: {
    title?: string;
    recipientLabel?: string | null;
    matterId?: string | null;
    clientRecordId?: string | null;
    params?: Record<string, unknown>;
    prefillFromMatter?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  let matterId = act.matterId;
  if (body.matterId !== undefined) {
    matterId = body.matterId;
    if (matterId) {
      try {
        await assertMatterAccess(user, matterId);
      } catch {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
    }
  }

  let legalCorpusKey = act.legalCorpusKey;
  if (matterId && matterId !== act.matterId) {
    const m = await scorpDb.matter.findUnique({
      where: { id: matterId },
      select: { legalCorpusKey: true, clientRecordId: true },
    });
    if (m?.legalCorpusKey) legalCorpusKey = m.legalCorpusKey;
  }

  let paramsJson: object | undefined;
  if (body.params || body.prefillFromMatter) {
    let merged = mergeLegalActParams(act.templateKey, {
      ...(act.paramsJson as Record<string, unknown>),
      ...(body.params ?? {}),
    });
    if (body.prefillFromMatter && matterId) {
      const prefilled = await prefillParamsFromMatter(act.templateKey, matterId);
      merged = mergeLegalActParams(act.templateKey, applyMatterPrefill(merged, prefilled));
    }
    paramsJson = merged as object;
  }

  const updated = await scorpDb.procedureAct.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: body.title.trim() || act.title } : {}),
      ...(body.recipientLabel !== undefined ? { recipientLabel: body.recipientLabel } : {}),
      ...(body.matterId !== undefined ? { matterId } : {}),
      ...(body.clientRecordId !== undefined ? { clientRecordId: body.clientRecordId } : {}),
      ...(paramsJson ? { paramsJson } : {}),
      legalCorpusKey,
      updatedByUserId: user.id,
    },
  });

  return NextResponse.json({
    act: {
      ...updated,
      params: mergeLegalActParams(updated.templateKey, updated.paramsJson as Record<string, unknown>),
    },
    clientContribute: legalActClientContributeMeta(updated),
  });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const act = await scorpDb.procedureAct.findUnique({ where: { id } });
  if (!act) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canAccessProcedureAct(user, act))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  if (isClientOriginAct(act) && !canViewAllMatters(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  await scorpDb.procedureAct.delete({ where: { id } });
  if (isClientOriginAct(act)) await clearClientActAlerts(act.createdByUserId, id).catch(() => {});
  return NextResponse.json({ ok: true });
}