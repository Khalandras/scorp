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
 */
export function resolveLabelOffset(
  baseX: number,
  baseY: number,
  w: number,
  h: number,
  priority: number,
  placed: LabelRect[],
  minPriorityToHide: number,
): { x: number; y: number } | null {
  for (const [ox, oy] of OFFSETS) {
    const candidate: LabelRect = { x: baseX + ox, y: baseY + oy, w, h, priority };
    if (!placed.some((p) => overlaps(candidate, p, 2))) {
      placed.push(candidate);
      return { x: baseX + ox, y: baseY + oy };
    }
  }
  if (priority < minPriorityToHide) return null;
  const fallback: LabelRect = { x: baseX, y: baseY, w, h, priority };
  placed.push(fallback);
  return { x: baseX, y: baseY };
}