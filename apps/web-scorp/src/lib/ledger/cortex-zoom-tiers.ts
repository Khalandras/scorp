import type { LedgerGraphNode } from "@/lib/ledger/ledger-graph";

export type CortexZoomTier = 1 | 2 | 3 | 4;

export function cortexZoomTier(globalScale: number): CortexZoomTier {
  if (globalScale < 0.55) return 1;
  if (globalScale < 0.95) return 2;
  if (globalScale < 1.55) return 3;
  return 4;
}

export function isPivotHub(node: LedgerGraphNode, degree: number): boolean {
  if (node.kind === "group") return true;
  if (node.kind === "place" && degree >= 2) return true;
  return degree >= 4;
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

/** Doit-on dessiner le libellé sur le canvas (pas le tooltip). */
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

  if (tier === 1) return isPivotHub(node, degree);
  if (tier === 2) {
    if (isPivotHub(node, degree)) return true;
    return degree >= 2;
  }
  if (tier === 3) {
    if (isPivotHub(node, degree)) return true;
    return degree >= 2;
  }
  return degree >= 1 || node.kind === "group" || node.kind === "place";
}

export function linkOpacityForTier(tier: CortexZoomTier, base: number): number {
  if (tier === 1) return 0.08;
  if (tier === 2) return Math.min(base, 0.12);
  if (tier === 3) return Math.min(base, 0.16);
  return base;
}

export function labelPriority(node: LedgerGraphNode, degree: number, emphasized: boolean): number {
  if (emphasized) return 1000;
  if (node.kind === "group") return 800 + degree;
  if (node.kind === "place") return 700 + degree;
  return degree;
}