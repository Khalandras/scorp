import type { LedgerGraphLink, LedgerGraphNode } from "@/lib/ledger/ledger-graph";
import { bfsDistances } from "@/lib/ledger/cortex-bfs";

export type SimPoint = { x?: number; y?: number; fx?: number | null; fy?: number | null; id: string };

function linkEndpoint(raw: string | { id?: string }): string {
  return typeof raw === "string" ? raw : (raw.id ?? "");
}

/** Composantes connexes (union-find). */
export function connectedComponents(
  nodeIds: string[],
  links: LedgerGraphLink[],
): Map<string, number> {
  const parent = new Map<string, string>();
  for (const id of nodeIds) parent.set(id, id);
  const find = (x: string): string => {
    let p = parent.get(x) ?? x;
    while (p !== parent.get(p)) p = parent.get(p) ?? p;
    let cur = x;
    while (cur !== p) {
      const next = parent.get(cur) ?? cur;
      parent.set(cur, p);
      cur = next;
    }
    return p;
  };
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  for (const l of links) {
    union(linkEndpoint(l.source), linkEndpoint(l.target));
  }
  const comp = new Map<string, number>();
  let idx = 0;
  const rootToIdx = new Map<string, number>();
  for (const id of nodeIds) {
    const r = find(id);
    if (!rootToIdx.has(r)) rootToIdx.set(r, idx++);
    comp.set(id, rootToIdx.get(r)!);
  }
  return comp;
}

/** Îlots : repousse les composantes sur une grille. */
export function applyClusterIslandLayout(
  nodes: SimPoint[],
  links: LedgerGraphLink[],
  nodeByKind: Map<string, LedgerGraphNode["kind"]>,
) {
  const ids = nodes.map((n) => n.id);
  const comp = connectedComponents(ids, links);
  const compCount = Math.max(1, new Set(comp.values()).size);
  const cols = Math.ceil(Math.sqrt(compCount));
  const spacing = 220;

  const centroids = new Map<number, { x: number; y: number }>();
  const uniqueComp = [...new Set(comp.values())];
  uniqueComp.forEach((ci, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    centroids.set(ci, {
      x: (col - (cols - 1) / 2) * spacing,
      y: (row - Math.floor(uniqueComp.length / cols) / 2) * spacing,
    });
  });

  for (const n of nodes) {
    const ci = comp.get(n.id) ?? 0;
    const c = centroids.get(ci) ?? { x: 0, y: 0 };
    const kind = nodeByKind.get(n.id);
    const jitter =
      (n.id.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0) % 80) - 40;
    n.fx = c.x + jitter * 0.35;
    n.fy = c.y + ((jitter * 7) % 60) - 30;
    if (kind === "group") {
      n.fx = c.x;
      n.fy = c.y;
    }
  }
}

/** Impact : anneaux concentriques BFS depuis le centre. */
export function applyImpactRadialLayout(
  nodes: SimPoint[],
  links: LedgerGraphLink[],
  centerId: string | null,
) {
  if (!centerId) return;
  const dist = bfsDistances(centerId, links, 6);
  const byRing = new Map<number, SimPoint[]>();
  for (const n of nodes) {
    const d = dist.get(n.id);
    if (d === undefined) continue;
    const list = byRing.get(d) ?? [];
    list.push(n);
    byRing.set(d, list);
  }

  for (const [ring, ringNodes] of byRing) {
    const radius = ring === 0 ? 0 : 55 + (ring - 1) * 78;
    ringNodes.forEach((n, i) => {
      if (ring === 0) {
        n.fx = 0;
        n.fy = 0;
        return;
      }
      const angle = (i / ringNodes.length) * Math.PI * 2 - Math.PI / 2;
      n.fx = Math.cos(angle) * radius;
      n.fy = Math.sin(angle) * radius;
    });
  }

  for (const n of nodes) {
    if (!dist.has(n.id)) {
      const angle = (n.id.length * 17) % 360 * (Math.PI / 180);
      n.fx = Math.cos(angle) * 280;
      n.fy = Math.sin(angle) * 280;
    }
  }
}

/** Relâche positions figées (constellation). */
export function releaseFrozenPositions(nodes: SimPoint[]) {
  for (const n of nodes) {
    n.fx = null;
    n.fy = null;
  }
}