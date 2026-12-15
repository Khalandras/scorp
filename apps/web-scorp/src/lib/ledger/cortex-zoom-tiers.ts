import type { LedgerGraphNode } from "@/lib/ledger/ledger-graph";

export type CortexZoomTier = 1 | 2 | 3 | 4;

export function cortexZoomTier(globalScale: number): CortexZoomTier {
  if (globalScale < 0.7) return 1;
  if (globalScale < 1.15) return 2;
  if (globalScale < 1.75) return 3;
  return 4;
}

/** Pivot visible au palier 1 (vue très éloignée). */
export function isMajorPivot(node: LedgerGraphNode, degree: number): boolean {
  if (node.kind === "group") return true;
  if (node.kind === "place" && degree >= 3) return true;
  if (node.kind === "person" && degree >= 5) return true;
  return false;
}

/** Alias pour le rendu soma (clarté tier 1). */
export function isPivotHub(node: LedgerGraphNode, degree: number): boolean {
  return isMajorPivot(node, degree);
}

export type LabelVisibilityInput = {
  globalScale: number;
  tier: CortexZoomTier;
  node: LedgerGraphNode;
  degree: number;
  emphasized: boolean;
  hovered: boolean;
  spotlightActive: boolean;
  spotlightDistance: number | null;
  focusDepth: 1 | 2;
};

export function shouldPaintNodeLabel(input: LabelVisibilityInput): boolean {
  const {
    tier,
    node,
    degree,
    emphasized,
    hovered,
    spotlightActive,
    spotlightDistance,
    focusDepth,
  } = input;

  if (emphasized || hovered) return true;
  if (spotlightActive && spotlightDistance !== null && spotlightDistance > focusDepth) {
    return false;
  }
  if (spotlightActive && spotlightDistance !== null && spotlightDistance <= 2) return true;

  if (tier === 1) return isMajorPivot(node, degree);
  if (tier === 2) return isMajorPivot(node, degree) || degree >= 3;
  if (tier === 3) return degree >= 1;
  return degree >= 1 || node.kind === "group" || node.kind === "place";
}

export function linkOpacityForTier(tier: CortexZoomTier, base: number): number {
  if (tier === 1) return 0.08;
  if (tier === 2) return Math.min(base, 0.12);
  if (tier === 3) return Math.min(base, 0.16);
  return base;
}

export type LabelPriorityInput = {
  node: LedgerGraphNode;
  degree: number;
  emphasized: boolean;
  hovered: boolean;
  spotlightDistance: number | null;
};

export function labelPriority(input: LabelPriorityInput): number {
  const { node, degree, emphasized, hovered, spotlightDistance } = input;
  if (emphasized || hovered) return 1000;
  if (spotlightDistance === 1) return 900 + degree;
  if (node.kind === "group") return 800 + degree;
  if (node.kind === "place") return 700 + degree;
  return degree;
}

export function minLabelPriorityToShow(tier: CortexZoomTier, degree: number): number {
  if (tier === 1) return 750;
  if (tier === 2) return 350;
  if (tier === 3) return 80;
  return degree >= 2 ? 4 : 2;
}