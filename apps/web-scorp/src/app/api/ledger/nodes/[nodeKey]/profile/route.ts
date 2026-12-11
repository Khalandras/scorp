import { NextResponse } from "next/server";
import { patchNodeProfileBody } from "@/lib/ledger/ledger-api-schemas";
import { assertLedgerWriteApiAccess } from "@/lib/ledger/require-ledger-write";
import { parseNodeId } from "@/lib/ledger/ledger-graph";
import { scorpDb } from "@khalandras/db-scorp";

type Params = { params: Promise<{ nodeKey: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const authResult = await assertLedgerWriteApiAccess();
  if (!authResult.ok) return new NextResponse(null, { status: authResult.status });

  const nodeKey = decodeURIComponent((await params).nodeKey);
  if (!parseNodeId(nodeKey)) {
    return NextResponse.json({ error: "invalid_node" }, { status: 400 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const parsed = patchNodeProfileBody.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });

  const profile = await scorpDb.ledgerNodeProfile.upsert({
    where: { nodeKey },
    create: {
      nodeKey,
      territoryColor: parsed.data.territoryColor ?? null,
      territoryEnabled: parsed.data.territoryEnabled ?? false,
      alertLevel: parsed.data.alertLevel ?? "NONE",
      linkedClientRecordId: parsed.data.linkedClientRecordId ?? null,
      linkedOrganizationId: parsed.data.linkedOrganizationId ?? null,
      linkedMatterId: parsed.data.linkedMatterId ?? null,
    },
    update: {
      territoryColor: parsed.data.territoryColor,
      territoryEnabled: parsed.data.territoryEnabled,
      alertLevel: parsed.data.alertLevel,
      linkedClientRecordId: parsed.data.linkedClientRecordId,
      linkedOrganizationId: parsed.data.linkedOrganizationId,
      linkedMatterId: parsed.data.linkedMatterId,
    },
  });

  return NextResponse.json({ profile });
}