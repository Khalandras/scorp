import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";

/** Chemins stroke-only, viewBox 0 0 12 12, centrés. */
export const LEDGER_KIND_GLYPH_PATHS: Record<LedgerNodeKind, string> = {
  person: "M6 1 L11 6 L6 11 L1 6 Z",
  vehicle: "M6 1.2 L10.2 3.6 V8.4 L6 10.8 L1.8 8.4 V3.6 Z",
  group: "M6 1.5 L10.5 10.5 H1.5 Z",
  place: "M6 1.5 A4.5 4.5 0 1 1 6 10.5 M6 4 V8 M4 6 H8",
  matter: "M3 2.5 H8.5 L10.5 4.5 V9.5 H3 Z M3 2.5 L5 4.5 H8.5",
};

export const LEDGER_GLYPH_VIEWBOX = 12;
export const LEDGER_GLYPH_STROKE = 1.5;