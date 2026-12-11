import { NextResponse } from "next/server";
import { createLedgerEdgeBody } from "@/lib/ledger/ledger-api-schemas";
import { upsertLedgerEdge } from "@/lib/ledger/ledger-edge-upsert";
import { assertLedgerWriteApiAccess } from "@/lib/ledger/require-ledger-write";

export async function POST(request: Request) {
  const authResult = await assertLedgerWriteApiAccess();
  if (!authResult.ok) return new NextResponse(null, { status: authResult.status });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const parsed = createLedgerEdgeBody.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });

  const edge = await upsertLedgerEdge({
    ...parsed.data,
    createdByUserId: authResult.userId,
    observation: parsed.data.observation,
  });

  return NextResponse.json({ edge });
}