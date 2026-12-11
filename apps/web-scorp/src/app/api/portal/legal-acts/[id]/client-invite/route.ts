import { NextResponse } from "next/server";
import { getLegalActApiUser } from "@/lib/legal-acts/legal-act-api-auth";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import {
  clientContributeInviteExpiry,
  newClientContributeInviteToken,
  publicLegalActContributeUrl,
} from "@/lib/legal-acts/legal-act-client-invite";
import { isClientContributeEnabled } from "@/lib/legal-acts/legal-act-client-scope";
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
  if (act.status !== "DRAFT") {
    return NextResponse.json({ error: "not_draft" }, { status: 409 });
  }
  if (act.clientContributeClosedAt) {
    return NextResponse.json({ error: "contribute_closed" }, { status: 409 });
  }
  if (!isClientContributeEnabled(act.templateKey)) {
    return NextResponse.json({ error: "not_available" }, { status: 409 });
  }

  const token = newClientContributeInviteToken();
  const expiresAt = clientContributeInviteExpiry();
  const updated = await scorpDb.procedureAct.update({
    where: { id },
    data: {
      clientInviteToken: token,
      clientInviteExpiresAt: expiresAt,
      updatedByUserId: user.id,
    },
  });

  return NextResponse.json({
    inviteUrl: publicLegalActContributeUrl(token),
    expiresAt: expiresAt.toISOString(),
    ...legalActClientContributeMeta(updated),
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

  const updated = await scorpDb.procedureAct.update({
    where: { id },
    data: {
      clientInviteToken: null,
      clientInviteExpiresAt: null,
      updatedByUserId: user.id,
    },
  });

  return NextResponse.json({
    ok: true,
    ...legalActClientContributeMeta(updated),
  });
}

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

  return NextResponse.json(legalActClientContributeMeta(act));
}