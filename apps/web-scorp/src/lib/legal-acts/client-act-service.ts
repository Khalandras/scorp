import { NextResponse } from "next/server";
import { ProcedureActStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";
import { auth } from "@/auth";
import { clientActState, isClientOriginAct, ownsClientAct } from "@/lib/legal-acts/client-act-state";
import { isClientSelfTemplate, parseClientSelfPatch } from "@/lib/legal-acts/client-act-self";
import { clientActSubmitIssue, type ClientActSubmitIssue } from "@/lib/legal-acts/client-act-submit";
import { getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";

const MAX_OPEN_ACTS = 20;

type Failure = { error: string; status: number; issue?: ClientActSubmitIssue };

export async function getClientActApiUser(): Promise<{ userId: string } | { error: NextResponse }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  const user = await scorpDb.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, siteRole: true, isBanned: true },
  });
  if (!user || user.isBanned || user.siteRole !== SiteRole.CLIENT) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { userId: user.id };
}

export function clientActFailure(f: Failure) {
  return NextResponse.json({ error: f.error, issue: f.issue }, { status: f.status });
}

/** L'acte d'un autre compte répond « introuvable », sans révéler qu'il existe. */
export async function findOwnClientAct(userId: string, id: string) {
  const act = await scorpDb.procedureAct.findUnique({ where: { id } });
  return act && ownsClientAct(userId, act) ? act : null;
}

export async function listOwnClientActs(userId: string) {
  const rows = await scorpDb.procedureAct.findMany({
    where: { createdByUserId: userId, paramsJson: { path: ["clientOrigin"], equals: true } },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
  return rows.filter(isClientOriginAct);
}

/** Écriture possible seulement tant que l'acte n'est pas remis au cabinet. */
function openActWhere(userId: string, id: string) {
  return {
    id,
    createdByUserId: userId,
    status: ProcedureActStatus.DRAFT,
    clientContributeClosedAt: null,
  };
}

export async function createClientAct(
  userId: string,
  templateKey: unknown,
): Promise<{ id: string } | Failure> {
  if (typeof templateKey !== "string" || !isClientSelfTemplate(templateKey)) {
    return { error: "template_forbidden", status: 403 };
  }
  const open = (await listOwnClientActs(userId)).filter((a) => clientActState(a) !== "published");
  if (open.length >= MAX_OPEN_ACTS) return { error: "too_many_acts", status: 409 };

  const profile = await scorpDb.userProfile.findUnique({
    where: { userId },
    select: { displayName: true },
  });
  const name = profile?.displayName?.trim() ?? "";
  const act = await scorpDb.procedureAct.create({
    data: {
      templateKey,
      title: getLegalActTemplate(templateKey).title,
      paramsJson: mergeLegalActParams(templateKey, {
        clientOrigin: true,
        senderMode: "represente",
        clientDisplayName: name,
        clientSignatoryName: name,
        modules: { client_signature: true },
      }) as object,
      createdByUserId: userId,
      updatedByUserId: userId,
    },
    select: { id: true },
  });
  return { id: act.id };
}

export async function saveClientAct(
  userId: string,
  id: string,
  body: unknown,
  submit: boolean,
): Promise<{ ok: true } | Failure> {
  const act = await findOwnClientAct(userId, id);
  if (!act) return { error: "not_found", status: 404 };
  if (clientActState(act) !== "draft") return { error: "locked", status: 409 };

  let patch: Record<string, unknown>;
  try {
    patch = parseClientSelfPatch(act.templateKey, body);
  } catch {
    return { error: "invalid_body", status: 400 };
  }
  const params = mergeLegalActParams(act.templateKey, {
    ...(act.paramsJson as Record<string, unknown>),
    ...patch,
  });
  if (submit) {
    const issue = clientActSubmitIssue(act.templateKey, params);
    if (issue) return { error: "incomplete", issue, status: 400 };
    delete params.clientReturnNote;
  }

  const res = await scorpDb.procedureAct.updateMany({
    where: openActWhere(userId, id),
    data: {
      paramsJson: params as object,
      recipientLabel: String(params.recipientLabel ?? "").trim() || null,
      updatedByUserId: userId,
      ...(submit ? { clientContributeClosedAt: new Date() } : {}),
    },
  });
  return res.count === 1 ? { ok: true } : { error: "locked", status: 409 };
}

export async function deleteClientAct(userId: string, id: string): Promise<{ ok: true } | Failure> {
  if (!(await findOwnClientAct(userId, id))) return { error: "not_found", status: 404 };
  const res = await scorpDb.procedureAct.deleteMany({ where: openActWhere(userId, id) });
  return res.count === 1 ? { ok: true } : { error: "locked", status: 409 };
}
