"use client";

import { useMemo } from "react";
import type { LedgerGraphLink, LedgerGraphNode } from "@/lib/ledger/ledger-graph";

export function LedgerGraphMinimap({
  nodes,
  links,
  focusId,
  className = "",
}: {
  nodes: LedgerGraphNode[];
  links: LedgerGraphLink[];
  focusId?: string | null;
  className?: string;
}) {
  const layout = useMemo(() => {
    if (nodes.length < 2) return null;
    const W = 96;
    const H = 64;
    const cx = W / 2;
    const cy = H / 2;
    const radius = Math.min(W, H) * 0.38;
    const pos = new Map<string, { x: number; y: number }>();
    nodes.forEach((n, i) => {
      const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
      pos.set(n.id, {
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      });
    });

    const seg = links
      .map((l) => {
        const a = pos.get(l.source);
        const b = pos.get(l.target);
        if (!a || !b) return null;
        return `${a.x},${a.y} ${b.x},${b.y}`;
      })
      .filter(Boolean) as string[];

    return { pos, seg, W, H, focusId };
  }, [nodes, links, focusId]);

  if (!layout) return null;

  return (
    <div
      className={`pointer-events-none absolute bottom-3 right-3 z-20 rounded border border-[var(--ledger-border)] bg-black/50 p-1 backdrop-blur-md ${className}`}
      aria-hidden
    >
      <svg width={layout.W} height={layout.H} className="block">
        {layout.seg.map((points, i) => (
          <polyline
            key={i}
            points={points}
            fill="none"
            stroke="color-mix(in srgb, var(--ledger-accent) 35%, transparent)"
            strokeWidth={0.5}
          />
        ))}
        {[...layout.pos.entries()].map(([id, p]) => (
          <circle
            key={id}
            cx={p.x}
            cy={p.y}
            r={id === layout.focusId ? 2.2 : 1.2}
            fill={
              id === layout.focusId
                ? "var(--ledger-accent)"
                : "color-mix(in srgb, var(--ledger-muted) 80%, white)"
            }
          />
        ))}
      </svg>
    </div>
  );
}