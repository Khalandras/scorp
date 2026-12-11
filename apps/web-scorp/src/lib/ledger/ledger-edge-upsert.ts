import type { LedgerAlertLevel, LedgerCertainty, LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";
import { appendObservation } from "@/lib/ledger/ledger-edge-merge";
import { normalizeEdgeEndpoints, normalizeLabel } from "@/lib/ledger/ledger-edge-orientation";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import { scorpDb } from "@khalandras/db-scorp";

export type UpsertLedgerEdgeInput = {
  fromKind: LedgerNodeKind;
  fromId: string;
  toKind: LedgerNodeKind;
  toId: string;
  category: LedgerEdgeCategory;
  label?: string | null;
  certainty?: LedgerCertainty;
  alertLevel?: LedgerAlertLevel;
  observation?: { note: string; date?: string };
  createdByUserId?: string | null;
  backfillKey?: string | null;
};

export async function upsertLedgerEdge(input: UpsertLedgerEdgeInput) {
  const norm = normalizeEdgeEndpoints(
    input.category,
    input.fromKind,
    input.fromId,
    input.toKind,
    input.toId,
  );
  const labelNorm = normalizeLabel(input.label ?? null);

  if (input.backfillKey) {
    const existing = await scorpDb.ledgerEdge.findUnique({
      where: { backfillKey: input.backfillKey },
    });
    if (existing) return existing;
    return scorpDb.ledgerEdge.create({
      data: {
        ...norm,
        category: input.category,
        label: input.label?.trim() || null,
        certainty: input.certainty ?? "CONFIRMED",
        alertLevel: input.alertLevel ?? "NONE",
        observationsJson: input.observation
          ? appendObservation([], {
              note: input.observation.note,
              date: input.observation.date,
              authorUserId: input.createdByUserId ?? "",
            })
          : [],
        observationCount: input.observation ? 1 : 1,
        backfillKey: input.backfillKey,
        createdByUserId: input.createdByUserId ?? null,
      },
    });
  }

  const candidates = await scorpDb.ledgerEdge.findMany({
    where: {
      fromKind: norm.fromKind,
      fromId: norm.fromId,
      toKind: norm.toKind,
      toId: norm.toId,
      category: input.category,
    },
    take: 20,
  });

  const match = candidates.find((e) => normalizeLabel(e.label) === labelNorm);

  if (match && input.observation) {
    const observationsJson = appendObservation(match.observationsJson, {
      note: input.observation.note,
      date: input.observation.date,
      authorUserId: input.createdByUserId ?? "",
    });
    return scorpDb.ledgerEdge.update({
      where: { id: match.id },
      data: {
        observationCount: observationsJson.length,
        observationsJson,
        updatedAt: new Date(),
        certainty: input.certainty ?? match.certainty,
      },
    });
  }

  if (match) return match;

  const observationsJson = input.observation
    ? appendObservation([], {
        note: input.observation.note,
        date: input.observation.date,
        authorUserId: input.createdByUserId ?? "",
      })
    : [];

  return scorpDb.ledgerEdge.create({
    data: {
      ...norm,
      category: input.category,
      label: input.label?.trim() || null,
      certainty: input.certainty ?? "CONFIRMED",
      alertLevel: input.alertLevel ?? "NONE",
      observationsJson,
      observationCount: Math.max(1, observationsJson.length),
      createdByUserId: input.createdByUserId ?? null,
    },
  });
}