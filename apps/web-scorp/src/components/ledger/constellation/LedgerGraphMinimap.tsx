"use client";

import { useMemo, useState } from "react";
import type { CortexViewport } from "@/components/ledger/constellation/LedgerForceGraph";
import type { CortexZoomTier } from "@/lib/ledger/cortex-zoom-tiers";
import type { LedgerGraphNode } from "@/lib/ledger/ledger-graph";

const W = 130;
const H = 90;

export function LedgerGraphMinimap({
  nodes,
  positions,
  viewport,
  focusId,
  zoomTier,
}: {
  nodes: LedgerGraphNode[];
  positions: Map<string, { x: number; y: number }>;
  viewport: CortexViewport;
  focusId?: string | null;
  zoomTier: CortexZoomTier;
}) {
  const [hidden, setHidden] = useState(false);

  const layout = useMemo(() => {
    if (nodes.length < 2 || positions.size < 2) return null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const pts: { id: string; gx: number; gy: number }[] = [];

    for (const n of nodes) {
      const p = positions.get(n.id);
      if (!p) continue;
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
      pts.push({ id: n.id, gx: p.x, gy: p.y });
    }
    if (pts.length < 2) return null;

    const pad = 24;
    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    const scale = Math.min((W - pad) / spanX, (H - pad) / spanY);
    const pos = new Map<string, { x: number; y: number }>();
    for (const p of pts) {
      pos.set(p.id, {
        x: (p.gx - minX) * scale + pad / 2,
        y: (p.gy - minY) * scale + pad / 2,
      });
    }

    const viewCx = -viewport.x / viewport.k;
    const viewCy = -viewport.y / viewport.k;
    const viewW = W / viewport.k / scale;
    const viewH = H / viewport.k / scale;
    const rx = (viewCx - minX) * scale + pad / 2;
    const ry = (viewCy - minY) * scale + pad / 2;

    return {
      pos,
      bounds: { minX, minY, spanX, spanY, scale },
      viewRect: {
        x: rx - viewW / 2,
        y: ry - viewH / 2,
        w: Math.max(12, viewW),
        h: Math.max(10, viewH),
      },
      focusId,
    };
  }, [nodes, positions, viewport, focusId]);

  if (!layout || (zoomTier < 3 && !hidden)) return null;

  if (hidden) {
    return (
      <button
        type="button"
        className="pointer-events-auto absolute bottom-3 left-3 z-20 rounded border border-[var(--ledger-border)] bg-black/55 px-2 py-1 text-[10px] text-[var(--ledger-muted)] backdrop-blur-md"
        onClick={() => setHidden(false)}
      >
        Radar
      </button>
    );
  }

  return (
    <div
      className="pointer-events-auto absolute bottom-3 left-3 z-20 rounded border border-[var(--ledger-border)] bg-black/55 backdrop-blur-md"
      aria-label="Mini-carte radar"
    >
      <motionHeader onHide={() => setHidden(true)} />
      <svg width={W} height={H} className="block">
        <rect
          x={0}
          y={0}
          width={W}
          height={H}
          fill="rgba(0,0,0,0.15)"
          stroke="color-mix(in srgb, var(--ledger-border) 60%, transparent)"
        />
        {[...layout.pos.entries()].map(([id, p]) => (
          <circle
            key={id}
            cx={p.x}
            cy={p.y}
            r={id === layout.focusId ? 2 : 1.1}
            fill={
              id === layout.focusId
                ? "var(--ledger-accent)"
                : "color-mix(in srgb, var(--ledger-muted) 75%, white)"
            }
          />
        ))}
        <rect
          x={layout.viewRect.x}
          y={layout.viewRect.y}
          width={layout.viewRect.w}
          height={layout.viewRect.h}
          fill="none"
          stroke="var(--ledger-accent)"
          strokeWidth={1}
          strokeDasharray="3 2"
          opacity={0.85}
        />
      </svg>
    </div>
  );
}

function motionHeader({ onHide }: { onHide: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[var(--ledger-border)] px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-[var(--ledger-muted)]">
      <span>Radar</span>
      <button type="button" className="text-[var(--ledger-muted)] hover:text-[var(--ledger-text)]" onClick={onHide}>
        ×
      </button>
    </div>
  );
}