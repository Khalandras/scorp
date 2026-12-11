import { NextResponse } from "next/server";
import { appendObservation } from "@/lib/ledger/ledger-edge-merge";
import { patchLedgerEdgeBody } from "@/lib/ledger/ledger-api-schemas";
import { assertLedgerWriteApiAccess } from "@/lib/ledger/require-ledger-write";
import { scorpDb } from "@khalandras/db-scorp";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const authResult = await assertLedgerWriteApiAccess();
  if (!authResult.ok) return new NextResponse(null, { status: authResult.status });

  const { id } = await params;
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const parsed = patchLedgerEdgeBody.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });

  const existing = await scorpDb.ledgerEdge.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const data: {
    category?: typeof parsed.data.category;
    label?: string | null;
    certainty?: typeof parsed.data.certainty;
    alertLevel?: typeof parsed.data.alertLevel;
    observationsJson?: object;
    observationCount?: number;
  } = {
    category: parsed.data.category,
    label: parsed.data.label,
    certainty: parsed.data.certainty,
    alertLevel: parsed.data.alertLevel,
  };
  if (parsed.data.appendObservation) {
    const list = appendObservation(existing.observationsJson, {
      ...parsed.data.appendObservation,
      authorUserId: authResult.userId,
    });
    data.observationsJson = list;
    data.observationCount = list.length;
  }

  const edge = await scorpDb.ledgerEdge.update({
    where: { id },
    data,
  });

  return NextResponse.json({ edge });
}

export async function DELETE(_request: Request, { params }: Params) {
  const authResult = await assertLedgerWriteApiAccess();
  if (!authResult.ok) return new NextResponse(null, { status: authResult.status });
  const { id } = await params;
  await scorpDb.ledgerEdge.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}