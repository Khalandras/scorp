import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";

const DIRECTIONAL = new Set<LedgerEdgeCategory>([
  "HIERARCHY",
  "CLIENT_DEFENSE",
  "VEHICLE_USE",
  "MEMBERSHIP",
]);

export function normalizeEdgeEndpoints(
  category: LedgerEdgeCategory,
  fromKind: LedgerNodeKind,
  fromId: string,
  toKind: LedgerNodeKind,
  toId: string,
): { fromKind: LedgerNodeKind; fromId: string; toKind: LedgerNodeKind; toId: string } {
  if (DIRECTIONAL.has(category)) {
    return { fromKind, fromId, toKind, toId };
  }
  const a = `${fromKind}:${fromId}`;
  const b = `${toKind}:${toId}`;
  if (a.localeCompare(b) <= 0) {
    return { fromKind, fromId, toKind, toId };
  }
  return { fromKind: toKind, fromId: toId, toKind: fromKind, toId: fromId };
}

export function normalizeLabel(label: string | null | undefined): string | null {
  const t = label?.trim();
  return t ? t.toLowerCase() : null;
}