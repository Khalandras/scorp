import { NextResponse } from "next/server";
import { getLegalActApiUser } from "@/lib/legal-acts/legal-act-api-auth";
import { createProcedureAct } from "@/lib/legal-acts/create-procedure-act";
import { buildProcedureActListWhere } from "@/lib/legal-acts/procedure-act-list-where";
import { assertMatterAccess } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(request: Request) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const url = new URL(request.url);
  const matterId = url.searchParams.get("matterId")?.trim() || undefined;
  const clientRecordId = url.searchParams.get("clientRecordId")?.trim() || undefined;
  const unassigned = url.searchParams.get("unassigned") === "true";
  const templateKey = url.searchParams.get("templateKey")?.trim() || undefined;
  const statusRaw = url.searchParams.get("status")?.trim().toLowerCase();
  const status =
    statusRaw === "draft" || statusRaw === "final" || statusRaw === "review" ? statusRaw : undefined;
  const q = url.searchParams.get("q")?.trim() || undefined;
  const linkedMatter = url.searchParams.get("linkedMatter") === "true";
  const take = Math.min(Math.max(Number(url.searchParams.get("take")) || 100, 1), 200);

  if (matterId) {
    try {
      await assertMatterAccess(user, matterId);
    } catch {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  }

  const where = buildProcedureActListWhere(user, {
    matterId,
    clientRecordId,
    unassigned,
    linkedMatter,
    templateKey,
    status,
    q,
  });

  const rows = await scorpDb.procedureAct.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take,
    select: {
      id: true,
      templateKey: true,
      status: true,
      title: true,
      recipientLabel: true,
      matterId: true,
      clientRecordId: true,
      sheetPageCount: true,
      updatedAt: true,
      matter: { select: { number: true, title: true } },
      clientRecord: { select: { displayName: true } },
    },
  });

  return NextResponse.json({ acts: rows });
}

export async function POST(request: Request) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  let body: {
    templateKey?: string;
    matterId?: string | null;
    clientRecordId?: string | null;
    chronologieActId?: string;
    copyFromActId?: string;
    title?: string;
    recipientLabel?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  try {
    const act = await createProcedureAct(user, body);
    return NextResponse.json({ act });
  } catch (e) {
    const code = e instanceof Error ? e.message : "unknown";
    if (code === "missing_template") {
      return NextResponse.json({ error: "missing_template" }, { status: 400 });
    }
    if (code.startsWith("legal_act_template_unknown")) {
      return NextResponse.json({ error: "unknown_template" }, { status: 400 });
    }
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
}