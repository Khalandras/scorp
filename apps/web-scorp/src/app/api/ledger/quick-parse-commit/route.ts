import { NextResponse } from "next/server";
import { quickParseCommitBody } from "@/lib/ledger/ledger-api-schemas";
import { upsertLedgerEdge } from "@/lib/ledger/ledger-edge-upsert";
import { assertLedgerWriteApiAccess } from "@/lib/ledger/require-ledger-write";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import { nodeId } from "@/lib/ledger/ledger-graph";
import { scorpDb } from "@khalandras/db-scorp";

async function resolveEntity(
  draft: { ref: "existing" | "new"; kind: LedgerNodeKind; id?: string; draftLabel?: string },
): Promise<{ kind: LedgerNodeKind; id: string }> {
  if (draft.ref === "existing" && draft.id) {
    return { kind: draft.kind, id: draft.id };
  }
  const label = draft.draftLabel?.trim() || "Inconnu";
  switch (draft.kind) {
    case "person": {
      const p = await scorpDb.ledgerPerson.create({ data: { displayName: label } });
      return { kind: "person", id: p.id };
    }
    case "vehicle": {
      const normalized = label.replace(/\W/g, "").toUpperCase() || `TMP${Date.now()}`;
      const v = await scorpDb.ledgerVehicle.create({
        data: { plateDisplay: label, plateNormalized: normalized },
      });
      return { kind: "vehicle", id: v.id };
    }
    case "place": {
      const pl = await scorpDb.ledgerPlace.create({ data: { label } });
      return { kind: "place", id: pl.id };
    }
    case "group": {
      const g = await scorpDb.ledgerGroup.create({ data: { name: label } });
      return { kind: "group", id: g.id };
    }
    case "matter":
      throw new Error("matter_create_forbidden");
    default:
      throw new Error("invalid_kind");
  }
}

export async function POST(request: Request) {
  const authResult = await assertLedgerWriteApiAccess();
  if (!authResult.ok) return new NextResponse(null, { status: authResult.status });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const parsed = quickParseCommitBody.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });

  const createdEdges: string[] = [];
  const createdNodeKeys = new Set<string>();
  let focusNodeKey: string | null = null;

  try {
    for (const clause of parsed.data.clauses) {
      const subject = await resolveEntity(clause.subject);
      const object = await resolveEntity(clause.object);
      createdNodeKeys.add(nodeId(subject.kind, subject.id));
      createdNodeKeys.add(nodeId(object.kind, object.id));
      focusNodeKey = nodeId(subject.kind, subject.id);

      const edge = await upsertLedgerEdge({
        fromKind: subject.kind,
        fromId: subject.id,
        toKind: object.kind,
        toId: object.id,
        category: clause.category,
        label: clause.label,
        certainty: clause.certainty ?? "CONFIRMED",
        createdByUserId: authResult.userId,
        observation: {
          note: `${clause.label} ${clause.object.draftLabel ?? object.id}`.trim(),
        },
      });
      createdEdges.push(edge.id);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "commit_failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json({
    createdEdges,
    focusNodeKey,
    createdNodeKeys: [...createdNodeKeys],
  });
}