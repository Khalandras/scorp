/** Sceau cabinet (cercle + losange + axes), partagé fallback hero et cartes OG. */

export const SCORP_SEAL_VIEWBOX = "0 0 200 200";

export const SCORP_SEAL_RING = { cx: 100, cy: 100, r: 98, strokeWidth: 0.65 } as const;

export const SCORP_SEAL_DIAMOND_PATH = "M100 28 L172 100 L100 172 L28 100 Z";

export const SCORP_SEAL_AXIS_V = { x1: 100, y1: 8, x2: 100, y2: 192, strokeWidth: 0.35 } as const;

export const SCORP_SEAL_AXIS_H = { x1: 8, y1: 100, x2: 192, y2: 100, strokeWidth: 0.35 } as const;

export type ScorpSealMarkColors = {
  gold: string;
  goldDim?: string;
  muted: string;
};

export const SCORP_SEAL_OG_OPACITY = 0.2;