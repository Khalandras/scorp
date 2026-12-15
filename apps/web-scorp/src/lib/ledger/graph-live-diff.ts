import type { LedgerGraphPayload } from "@/lib/ledger/ledger-graph";

export function diffLedgerGraphPulse(
  prev: LedgerGraphPayload | null,
  next: LedgerGraphPayload,
): { createdNodeKeys: string[]; createdLinkIds: string[] } {
  if (!prev) {
    return { createdNodeKeys: [], createdLinkIds: [] };
  }
  const prevNodeIds = new Set(prev.nodes.map((n) => n.id));
  const prevLinkIds = new Set(prev.links.map((l) => l.id));
  const createdNodeKeys = next.nodes.filter((n) => !prevNodeIds.has(n.id)).map((n) => n.id);
  const createdLinkIds = next.links.filter((l) => !prevLinkIds.has(l.id)).map((l) => l.id);
  return { createdNodeKeys, createdLinkIds };
}