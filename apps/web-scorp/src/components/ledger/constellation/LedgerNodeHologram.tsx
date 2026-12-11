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
      className="pointer-events-none absolute z-20 max-w-[min(16rem,42vw)] rounded border border-[color-mix(in_srgb,var(--scorp-gold)_65%,transparent)] bg-black/55 px-3 py-2 text-left shadow-lg backdrop-blur-md"
      style={{
        left: screenX,
        top: screenY,
        transform: `translate(${screenX > (typeof window !== "undefined" ? window.innerWidth * 0.55 : 400) ? "calc(-100% - 8px)" : "-50%"}, calc(-100% - 12px))`,
      }}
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