"use client";

import type { LedgerGraphNode } from "@/lib/ledger/ledger-graph";
import { ledgerNodeKindLabels } from "@/lib/ledger/ledger-graph-labels";

export function LedgerNodeHologram({
  node,
  degree,
  screenX,
  screenY,
}: {
  node: LedgerGraphNode;
  degree: number;
  screenX: number;
  screenY: number;
}) {
  return (
    <div
      className="pointer-events-none absolute z-20 max-w-[min(16rem,42vw)] -translate-x-1/2 -translate-y-[calc(100%+12px)] rounded border border-[color-mix(in_srgb,var(--ledger-accent)_55%,var(--scorp-gold)_45%)] bg-[color-mix(in_srgb,var(--ledger-bg)_78%,#000)] px-3 py-2 text-left shadow-[0_0_24px_rgba(0,200,255,0.12)] backdrop-blur-md"
      style={{ left: screenX, top: screenY }}
    >
      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--ledger-accent)]">
        {ledgerNodeKindLabels[node.kind]}
      </p>
      <p className="mt-1 font-display text-sm text-[var(--ledger-text)]">{node.label}</p>
      <p className="mt-1 font-mono text-[10px] text-[var(--ledger-muted)]">
        Liens · {degree}
        {node.meta.status ? ` · ${node.meta.status}` : ""}
      </p>
    </div>
  );
}