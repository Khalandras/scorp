import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";
import type { LedgerLinkKind } from "@/lib/ledger/ledger-graph";

export function legacyKindToCategory(kind: LedgerLinkKind): LedgerEdgeCategory {
  switch (kind) {
    case "owns":
      return "PROPERTY";
    case "member_of":
      return "MEMBERSHIP";
    case "matter_link":
      return "CLIENT_DEFENSE";
    case "co_sighting":
    default:
      return "OBSERVATION";
  }
}

export function edgePairKey(source: string, target: string): string {
  return source < target ? `${source}|${target}` : `${target}|${source}`;
}