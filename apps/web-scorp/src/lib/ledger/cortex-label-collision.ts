export const MAX_EDGE_LABELS_PER_FRAME = 12;

export type LabelRect = {
  x: number;
  y: number;
  w: number;
  h: number;
  priority: number;
};

function overlaps(a: LabelRect, b: LabelRect, pad: number): boolean {
  return !(
    a.x + a.w + pad < b.x ||
    b.x + b.w + pad < a.x ||
    a.y + a.h + pad < b.y ||
    b.y + b.h + pad < a.y
  );
}

const OFFSETS: [number, number][] = [
  [0, 0],
  [0, 14],
  [0, -14],
  [16, 0],
  [-16, 0],
  [12, 12],
  [-12, 12],
];

/**
 * Choisit un décalage pour éviter les collisions avec les boîtes déjà placées ce frame.
 * Retourne null si le libellé doit être masqué (priorité trop faible).
 * `spreads` élargit la recherche : chaque facteur multiplie les décalages essayés.
 */
export function resolveLabelOffset(
  baseX: number,
  baseY: number,
  w: number,
  h: number,
  priority: number,
  placed: LabelRect[],
  minPriorityToHide: number,
  spreads: readonly number[] = [1],
): { x: number; y: number } | null {
  for (const spread of spreads) {
    for (const [ox, oy] of OFFSETS) {
      const x = baseX + ox * spread;
      const y = baseY + oy * spread;
      const candidate: LabelRect = { x, y, w, h, priority };
      if (!placed.some((p) => overlaps(candidate, p, 2))) {
        placed.push(candidate);
        return { x, y };
      }
    }
  }
  if (priority < minPriorityToHide) return null;
  const fallback: LabelRect = { x: baseX, y: baseY, w, h, priority };
  placed.push(fallback);
  return { x: baseX, y: baseY };
}

export function tryPlaceEdgeLabelRect(
  baseX: number,
  baseY: number,
  w: number,
  h: number,
  priority: number,
  placed: LabelRect[],
  edgeCount: { n: number },
): { x: number; y: number } | null {
  if (edgeCount.n >= MAX_EDGE_LABELS_PER_FRAME) return null;
  const resolved = resolveLabelOffset(baseX, baseY, w, h, priority, placed, priority);
  if (!resolved) return null;
  edgeCount.n += 1;
  return resolved;
}

/** `transform.x/y` : point du graphe au centre de la vue, tel que fourni par `onZoom` de force-graph. */
export function isPointInGraphViewport(
  gx: number,
  gy: number,
  transform: { k: number; x: number; y: number },
  width: number,
  height: number,
  margin = 48,
): boolean {
  const sx = (gx - transform.x) * transform.k + width / 2;
  const sy = (gy - transform.y) * transform.k + height / 2;
  return sx >= -margin && sx <= width + margin && sy >= -margin && sy <= height + margin;
}