"use client";

import dynamic from "next/dynamic";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import type { ForceGraphMethods } from "react-force-graph-2d";
import { LedgerNodeHologram } from "@/components/ledger/constellation/LedgerNodeHologram";
import { useLedgerGraphPalette } from "@/components/ledger/constellation/useLedgerGraphPalette";
import { useReducedMotion } from "@/components/ledger/constellation/useReducedMotion";
import { edgePairKey } from "@/lib/ledger/ledger-legacy-cover";
import { drawLedgerKindGlyph } from "@/lib/ledger/draw-ledger-kind-glyph";
import {
  bfsDistances,
  linkSpotlightRank,
  spotlightTier,
} from "@/lib/ledger/cortex-bfs";
import {
  applyClusterIslandLayout,
  applyImpactRadialLayout,
  releaseFrozenPositions,
} from "@/lib/ledger/cortex-layout-modes";
import {
  isPointInGraphViewport,
  MAX_EDGE_LABELS_PER_FRAME,
  resolveLabelOffset,
  tryPlaceEdgeLabelRect,
  type LabelRect,
} from "@/lib/ledger/cortex-label-collision";
import { forceCollide } from "d3-force";
import { shortEdgeLabel, nodeSubMetaLine } from "@/lib/ledger/cortex-link-labels";
import {
  cortexZoomTier,
  isPivotHub,
  labelPriority,
  linkOpacityForTier,
  minLabelPriorityToShow,
  shouldPaintNodeLabel,
} from "@/lib/ledger/cortex-zoom-tiers";
import type { CortexViewMode } from "@/lib/ledger/ledger-graph-view";
import type { LedgerGraphLink, LedgerGraphNode, LedgerNodeKind } from "@/lib/ledger/ledger-graph";

const CATEGORY_COLORS: Record<string, string> = {
  FAMILY: "#f472b6",
  ROMANTIC: "#fb7185",
  FRIENDLY: "#34d399",
  PARTNER: "#a78bfa",
  HIERARCHY: "#fbbf24",
  CLIENT_DEFENSE: "#60a5fa",
  MEMBERSHIP: "#38bdf8",
  PROPERTY: "#d4af37",
  VEHICLE_USE: "#94a3b8",
  LOCATION: "#10b981",
  RIVALRY: "#ef4444",
  FINANCIAL: "#f59e0b",
  OBSERVATION: "#5ec9a8",
};

/** Nom mis en avant (survol ou sélection), dessiné par-dessus tout le graphe. */
type SpotlightLabel = { text: string; x: number; y: number; kind: LedgerNodeKind; color: string };

/** Libellé d'un lien du nœud mis en avant, posé après les noms s'il reste de la place. */
type SpotlightEdgeLabel = { text: string; x: number; y: number; color: string };

function spotlightLabelBox(ctx: CanvasRenderingContext2D, label: SpotlightLabel, globalScale: number) {
  const unit = 1 / globalScale;
  const glyph = 12 * unit;
  const padX = 7 * unit;
  const gap = 5 * unit;
  const height = 22 * unit;
  ctx.font = `600 ${13 * unit}px "JetBrains Mono", ui-monospace, monospace`;
  const width = padX * 2 + glyph + gap + ctx.measureText(label.text).width;
  return { unit, glyph, padX, gap, height, width, left: label.x - width / 2 };
}

function paintSpotlightEdgeLabels(
  ctx: CanvasRenderingContext2D,
  labels: SpotlightEdgeLabel[],
  placed: LabelRect[],
  globalScale: number,
) {
  ctx.save();
  ctx.font = `${Math.max(7, 8 / globalScale)}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let painted = 0;
  for (const label of labels) {
    if (painted >= MAX_EDGE_LABELS_PER_FRAME) break;
    const w = ctx.measureText(label.text).width + 6 / globalScale;
    const h = Math.max(8, 10 / globalScale);
    // Seuil infini : sans place libre, le libellé est masqué plutôt que superposé.
    const spot = resolveLabelOffset(label.x - w / 2, label.y - h / 2, w, h, 0, placed, Infinity, [1, 2, 3]);
    if (!spot) continue;
    ctx.fillStyle = hexAlpha(label.color, 0.88);
    ctx.fillText(label.text, spot.x + w / 2, spot.y + h / 2);
    painted += 1;
  }
  ctx.restore();
}

function paintSpotlightLabel(ctx: CanvasRenderingContext2D, label: SpotlightLabel, globalScale: number) {
  ctx.save();
  const { unit, glyph, padX, gap, height, width, left } = spotlightLabelBox(ctx, label, globalScale);
  const midY = label.y + height / 2;
  ctx.fillStyle = "rgba(5, 5, 6, 0.94)";
  ctx.fillRect(left, label.y, width, height);
  ctx.strokeStyle = "rgba(201, 162, 39, 0.9)";
  ctx.lineWidth = unit;
  ctx.strokeRect(left, label.y, width, height);
  drawLedgerKindGlyph(ctx, label.kind, left + padX + glyph / 2, midY, glyph, label.color, globalScale);
  ctx.fillStyle = "#f2cf5b";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label.text, left + padX + glyph + gap, midY);
  ctx.restore();
}

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

type GraphData = { nodes: LedgerGraphNode[]; links: LedgerGraphLink[]; revision?: string };

export type CortexViewport = { k: number; x: number; y: number };

export type LedgerForceGraphHandle = {
  flyToNode: (nodeId: string) => void;
  zoomToFit: () => void;
  zoomBy: (factor: number) => void;
  reorganize: () => void;
  getViewport: () => CortexViewport;
  getNodePositions: () => Map<string, { x: number; y: number }>;
};

type SimNode = LedgerGraphNode & {
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number;
  fy?: number;
  z?: number;
  __paintOrder?: number;
};

const GOLDEN_ANGLE = 2.39996;
const ORPHAN_SEED_RADIUS = 280;
const LINK_CURVE_MAIN = 0.16;
const LINK_CURVE_DENDRITE = -0.08;

function linkEndpointId(raw: string | { id?: string }): string {
  return typeof raw === "string" ? raw : (raw.id ?? "");
}

function seedOrphanPositions(nodes: SimNode[], links: LedgerGraphLink[]) {
  const touched = new Set<string>();
  for (const l of links) {
    touched.add(linkEndpointId(l.source as string | { id?: string }));
    touched.add(linkEndpointId(l.target as string | { id?: string }));
  }
  const orphans = nodes.filter((n) => !touched.has(n.id));
  orphans.forEach((n, i) => {
    const angle = i * GOLDEN_ANGLE;
    n.x = Math.cos(angle) * ORPHAN_SEED_RADIUS;
    n.y = Math.sin(angle) * ORPHAN_SEED_RADIUS;
  });
}

function seedNewNodesNearNeighbors(
  nodes: SimNode[],
  links: LedgerGraphLink[],
  hasCachedPosition: (id: string) => boolean,
  freeze: boolean,
) {
  const positioned = new Map<string, { x: number; y: number }>();
  for (const n of nodes) {
    if (typeof n.x === "number" && typeof n.y === "number") {
      positioned.set(n.id, { x: n.x, y: n.y });
    }
  }
  for (const n of nodes) {
    if (positioned.has(n.id) || hasCachedPosition(n.id)) continue;
    for (const l of links) {
      const sid = linkEndpointId(l.source as string | { id?: string });
      const tid = linkEndpointId(l.target as string | { id?: string });
      const otherId = sid === n.id ? tid : tid === n.id ? sid : null;
      if (!otherId) continue;
      const anchor = positioned.get(otherId);
      if (!anchor) continue;
      const angle =
        (n.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 360) * (Math.PI / 180);
      const r = 52;
      n.x = anchor.x + Math.cos(angle) * r;
      n.y = anchor.y + Math.sin(angle) * r;
      if (freeze) {
        n.fx = n.x;
        n.fy = n.y;
      }
      positioned.set(n.id, { x: n.x, y: n.y });
      break;
    }
  }
}

function buildDegreeMap(links: LedgerGraphLink[]): Map<string, number> {
  const degree = new Map<string, number>();
  const bump = (id: string) => degree.set(id, (degree.get(id) ?? 0) + 1);
  for (const l of links) {
    bump(linkEndpointId(l.source as string | { id?: string }));
    bump(linkEndpointId(l.target as string | { id?: string }));
  }
  return degree;
}

function buildNeighborSet(activeId: string | null, links: LedgerGraphLink[]): Set<string> {
  const neighbors = new Set<string>();
  if (!activeId) return neighbors;
  for (const l of links) {
    const sid = linkEndpointId(l.source as string | { id?: string });
    const tid = linkEndpointId(l.target as string | { id?: string });
    if (sid === activeId) neighbors.add(tid);
    if (tid === activeId) neighbors.add(sid);
  }
  return neighbors;
}

function buildRank2Set(activeId: string | null, links: LedgerGraphLink[]): Set<string> {
  const rank1 = buildNeighborSet(activeId, links);
  const rank2 = new Set<string>();
  if (!activeId || rank1.size === 0) return rank2;
  for (const id of rank1) {
    for (const n of buildNeighborSet(id, links)) {
      if (n !== activeId && !rank1.has(n)) rank2.add(n);
    }
  }
  return rank2;
}

function nodePhase(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return (h % 628) / 100;
}

function assignNodeDepth(nodes: SimNode[], degreeMap: Map<string, number>, activeNodeId: string | null) {
  for (const n of nodes) {
    const t = nodePhase(n.id) / 6.28;
    let z = -0.8 + t * 1.7;
    const degree = degreeMap.get(n.id) ?? 0;
    if (degree >= 3 || n.id === activeNodeId) {
      z = Math.max(z, 0.45);
    }
    n.z = z;
  }
}

function depthScaleFromZ(z: number): number {
  const t = (z + 0.8) / 1.7;
  return Math.min(1.22, Math.max(0.78, 0.78 + t * 0.44));
}

function clarityFromZ(z: number): number {
  const t = (z + 0.8) / 1.7;
  return 0.55 + 0.45 * Math.min(1, Math.max(0, t));
}

function somaRadius(degree: number): number {
  const capped = Math.min(degree, 8);
  return 3.5 + (capped / 8) * 4;
}

function hexAlpha(hex: string, alpha: number): string {
  if (hex.startsWith("#") && hex.length === 7) {
    const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
      .toString(16)
      .padStart(2, "0");
    return `${hex}${a}`;
  }
  return hex;
}

function linkImpulsePhase(linkId: string): number {
  let h = 0;
  for (let i = 0; i < linkId.length; i += 1) {
    h = (h * 33 + linkId.charCodeAt(i)) | 0;
  }
  return (h % 1000) / 1000;
}

type D3SimNode = SimNode & { x: number; y: number; vx?: number; vy?: number };

function forceOrphanRing(degreeById: Map<string, number>, ringRadius: number, pull: number) {
  let nodes: D3SimNode[] = [];
  const force = (alpha: number) => {
    for (const node of nodes) {
      if ((degreeById.get(node.id) ?? 0) !== 0) continue;
      const dx = node.x;
      const dy = node.y;
      const dist = Math.hypot(dx, dy) || 1;
      const drift = ((ringRadius - dist) / dist) * pull * alpha;
      node.vx = (node.vx ?? 0) + dx * drift;
      node.vy = (node.vy ?? 0) + dy * drift;
    }
  };
  force.initialize = (simNodes: D3SimNode[]) => {
    nodes = simNodes;
  };
  return force;
}

function drawLockReticle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const gap = r + 5;
  const len = 4;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.arc(x, y, gap, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const ticks: [number, number, number, number][] = [
    [x - gap - len, y - gap, x - gap, y - gap],
    [x + gap, y - gap, x + gap + len, y - gap],
    [x - gap - len, y + gap, x - gap, y + gap],
    [x + gap, y + gap, x + gap + len, y + gap],
  ];
  ctx.strokeStyle = hexAlpha(color, 0.9);
  ctx.lineWidth = 1;
  for (const [x1, y1, x2, y2] of ticks) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

type LinkPoint = { x: number; y: number };

function resolveLinkNode(
  raw: string | SimNode,
  nodeById: Map<string, SimNode>,
): SimNode | undefined {
  if (typeof raw === "object" && raw !== null && "x" in raw) {
    return raw as SimNode;
  }
  return nodeById.get(linkEndpointId(raw));
}

function quadraticControl(
  source: LinkPoint,
  target: LinkPoint,
  curvature: number,
): LinkPoint {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const dist = Math.hypot(dx, dy) || 1;
  const midX = (source.x + target.x) / 2;
  const midY = (source.y + target.y) / 2;
  const perpX = -dy / dist;
  const perpY = dx / dist;
  return {
    x: midX + perpX * dist * curvature,
    y: midY + perpY * dist * curvature,
  };
}

function pointOnQuadratic(source: LinkPoint, cp: LinkPoint, target: LinkPoint, t: number): LinkPoint {
  const u = 1 - t;
  return {
    x: u * u * source.x + 2 * u * t * cp.x + t * t * target.x,
    y: u * u * source.y + 2 * u * t * cp.y + t * t * target.y,
  };
}

function strokeQuadratic(
  ctx: CanvasRenderingContext2D,
  source: LinkPoint,
  cp: LinkPoint,
  target: LinkPoint,
) {
  ctx.beginPath();
  ctx.moveTo(source.x, source.y);
  ctx.quadraticCurveTo(cp.x, cp.y, target.x, target.y);
  ctx.stroke();
}

export const LedgerForceGraph = forwardRef(function LedgerForceGraph(
  {
    data,
    focusId,
    selectedNodeId,
    onNodeClick,
    onBackgroundClick,
    highlightNodeIds,
    linkPickActive,
    impactSimulationNodeId = null,
    resonanceCenterId = null,
    intersectionHighlightIds = null,
    viewMode = "constellation",
    focusDepth = 2,
    onViewportChange,
  }: {
    data: GraphData;
    focusId: string | null;
    selectedNodeId: string | null;
    onNodeClick: (node: LedgerGraphNode) => void;
    onBackgroundClick?: () => void;
    highlightNodeIds: string[];
    linkPickActive: boolean;
    impactSimulationNodeId?: string | null;
    resonanceCenterId?: string | null;
    intersectionHighlightIds?: Set<string> | null;
    viewMode?: CortexViewMode;
    focusDepth?: 1 | 2;
    onViewportChange?: (viewport: CortexViewport) => void;
  },
  ref,
) {
  const reduced = useReducedMotion();
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);
  const [focusHintConsumed, setFocusHintConsumed] = useState(false);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const globalScalePaintRef = useRef(1);
  const palette = useLedgerGraphPalette();
  const initialFocusId = focusHintConsumed ? null : focusId;
  const activeNodeId = selectedNodeId ?? hoverNodeId ?? initialFocusId;
  const rankCenterId = resonanceCenterId ?? impactSimulationNodeId ?? activeNodeId;
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined);
  const shellRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const lastFitKey = useRef("");
  const didFitRef = useRef(false);
  const lastPannedId = useRef<string | null>(null);
  const centroidRef = useRef({ x: 0, y: 0 });
  const nodeByIdRef = useRef<Map<string, SimNode>>(new Map());
  const layoutFrozenRef = useRef(false);
  const nodePositionCacheRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const [layoutSettled, setLayoutSettled] = useState(() => reduced);
  const dataEpochRef = useRef("");
  const [hoverScreen, setHoverScreen] = useState<{
    node: LedgerGraphNode;
    x: number;
    y: number;
  } | null>(null);
  const [hoverLink, setHoverLink] = useState<{
    link: LedgerGraphLink;
    x: number;
    y: number;
  } | null>(null);
  const viewportNotifyRaf = useRef(0);
  const [layoutEpoch, setLayoutEpoch] = useState(0);
  const centroidTickRef = useRef(0);
  const viewportRef = useRef<CortexViewport>({ k: 1, x: 0, y: 0 });
  const labelPlacedRef = useRef<LabelRect[]>([]);
  const edgeLabelCountRef = useRef({ n: 0 });
  const spotlightLabelsRef = useRef(new Map<string, SpotlightLabel>());
  const spotlightEdgeLabelsRef = useRef<SpotlightEdgeLabel[]>([]);
  const canvasSizeRef = useRef(canvasSize);
  canvasSizeRef.current = canvasSize;

  const resonanceMode = Boolean(resonanceCenterId && !impactSimulationNodeId);
  const spotlightCenterId = selectedNodeId ?? hoverNodeId;
  const spotlightActive = Boolean(spotlightCenterId);

  useEffect(() => {
    const epoch =
      data.revision ?? `${data.nodes.length}:${data.links.length}:${data.nodes[0]?.id ?? ""}`;
    if (epoch === dataEpochRef.current) return;
    dataEpochRef.current = epoch;
    layoutFrozenRef.current = false;
    didFitRef.current = false;
    centroidTickRef.current = 0;
    setLayoutSettled(reduced);
  }, [data.nodes, data.links, data.revision, reduced]);

  useEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      setCanvasSize({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const graphData = useMemo(() => {
    const links = data.links.map((l) => ({
      ...l,
      source: l.source,
      target: l.target,
    }));
    const nodes: SimNode[] = data.nodes.map((n) => {
      const cached = nodePositionCacheRef.current.get(n.id);
      if (cached) {
        return {
          ...n,
          x: cached.x,
          y: cached.y,
          fx: layoutFrozenRef.current ? cached.x : undefined,
          fy: layoutFrozenRef.current ? cached.y : undefined,
        };
      }
      return { ...n };
    });
    const hasCachedPosition = (id: string) => nodePositionCacheRef.current.has(id);
    seedNewNodesNearNeighbors(nodes, links, hasCachedPosition, layoutFrozenRef.current);
    if (!layoutFrozenRef.current) {
      seedOrphanPositions(nodes, links);
    } else {
      const touched = new Set<string>();
      for (const l of links) {
        touched.add(linkEndpointId(l.source as string | { id?: string }));
        touched.add(linkEndpointId(l.target as string | { id?: string }));
      }
      nodes.forEach((n, i) => {
        if (typeof n.x === "number" && typeof n.y === "number") return;
        if (touched.has(n.id)) return;
        const angle = i * GOLDEN_ANGLE;
        n.x = Math.cos(angle) * ORPHAN_SEED_RADIUS;
        n.y = Math.sin(angle) * ORPHAN_SEED_RADIUS;
        n.fx = n.x;
        n.fy = n.y;
      });
    }
    nodes.forEach((n, i) => {
      n.__paintOrder = i;
    });
    return { nodes, links };
  }, [data.nodes, data.links, layoutEpoch]);

  const graphDataWithCurvature = useMemo(() => {
    const groups = new Map<string, LedgerGraphLink[]>();
    for (const l of graphData.links) {
      const pk = edgePairKey(l.source, l.target);
      const arr = groups.get(pk) ?? [];
      arr.push(l);
      groups.set(pk, arr);
    }
    const links = graphData.links.map((l) => {
      const pk = edgePairKey(l.source, l.target);
      const arr = groups.get(pk) ?? [l];
      const idx = arr.findIndex((x) => x.id === l.id);
      if (arr.length <= 1) return { ...l, curvature: LINK_CURVE_MAIN };
      const sign = idx % 2 === 0 ? 1 : -1;
      const tier = Math.floor(idx / 2) + 1;
      return { ...l, curvature: sign * tier * 0.22 };
    });
    return { nodes: graphData.nodes, links };
  }, [graphData]);

  const degreeMap = useMemo(() => buildDegreeMap(graphDataWithCurvature.links), [graphDataWithCurvature.links]);

  const spotlightDist = useMemo(
    () => bfsDistances(spotlightCenterId, graphDataWithCurvature.links, 8),
    [spotlightCenterId, graphDataWithCurvature.links],
  );

  const nodeKindById = useMemo(
    () => new Map(graphData.nodes.map((n) => [n.id, n.kind])),
    [graphData.nodes],
  );

  useEffect(() => {
    assignNodeDepth(graphData.nodes, degreeMap, activeNodeId);
    nodeByIdRef.current = new Map(graphData.nodes.map((n) => [n.id, n]));
    graphData.nodes.sort((a, b) => {
      const za = a.z ?? 0;
      const zb = b.z ?? 0;
      if (za !== zb) return za - zb;
      const pa = labelPriority({
        node: a,
        degree: degreeMap.get(a.id) ?? 0,
        emphasized: activeNodeId === a.id,
        hovered: hoverNodeId === a.id,
        spotlightDistance: spotlightCenterId ? (spotlightDist.get(a.id) ?? null) : null,
      });
      const pb = labelPriority({
        node: b,
        degree: degreeMap.get(b.id) ?? 0,
        emphasized: activeNodeId === b.id,
        hovered: hoverNodeId === b.id,
        spotlightDistance: spotlightCenterId ? (spotlightDist.get(b.id) ?? null) : null,
      });
      return pb - pa;
    });
  }, [graphData.nodes, degreeMap, activeNodeId, hoverNodeId, spotlightCenterId, spotlightDist]);

  const rank1Set = useMemo(
    () => buildNeighborSet(rankCenterId, graphDataWithCurvature.links),
    [rankCenterId, graphDataWithCurvature.links],
  );

  const rank2Set = useMemo(
    () => buildRank2Set(rankCenterId, graphDataWithCurvature.links),
    [rankCenterId, graphDataWithCurvature.links],
  );

  const neighborSet = rank1Set;

  useEffect(() => {
    const g = fgRef.current;
    if (!g || layoutFrozenRef.current) return;

    const link = g.d3Force("link") as unknown as {
      distance?:
        | ((value: number) => void)
        | ((fn: (l: { source: SimNode; target: SimNode }) => number) => void);
    };
    (link?.distance as (fn: (l: { source: SimNode; target: SimNode }) => number) => void)?.(
      (l) => {
        const sid = typeof l.source === "object" ? l.source.id : linkEndpointId(l.source as string);
        const tid = typeof l.target === "object" ? l.target.id : linkEndpointId(l.target as string);
        const hub = Math.max(degreeMap.get(sid) ?? 0, degreeMap.get(tid) ?? 0);
        return 115 + Math.min(hub, 8) * 18;
      },
    );

    const charge = g.d3Force("charge") as unknown as {
      strength?: (fn: (n: SimNode) => number) => void;
      distanceMax?: (v: number) => void;
    };
    charge?.strength?.((n) => {
      const d = degreeMap.get(n.id) ?? 0;
      return -180 - Math.min(d, 10) * 34;
    });
    charge?.distanceMax?.(650);

    const center = g.d3Force("center") as unknown as { strength?: (v: number) => void };
    center?.strength?.(viewMode === "constellation" ? 0.05 : 0.03);

    g.d3Force(
      "collide",
      forceCollide((n: SimNode) => {
        const d = degreeMap.get(n.id) ?? 0;
        return 22 + Math.min(d, 8) * 2.5;
      }).iterations(2) as never,
    );

    g.d3Force("orphanRing", forceOrphanRing(degreeMap, 280, 0.06) as never);
  }, [graphData, degreeMap, viewMode]);

  useEffect(() => {
    const nodes = graphData.nodes;
    const links = graphDataWithCurvature.links;
    if (viewMode === "impact" && rankCenterId) {
      applyImpactRadialLayout(nodes, links, rankCenterId);
      layoutFrozenRef.current = true;
    } else if (viewMode === "clusters") {
      applyClusterIslandLayout(nodes, links, nodeKindById);
      layoutFrozenRef.current = true;
    } else if (viewMode === "constellation" && layoutEpoch > 0) {
      releaseFrozenPositions(nodes);
    }
    const g = fgRef.current as (ForceGraphMethods & { refresh?: () => void }) | undefined;
    g?.refresh?.();
  }, [viewMode, rankCenterId, graphData.nodes, graphDataWithCurvature.links, nodeKindById, layoutEpoch]);

  const highlightSet = useMemo(() => new Set(highlightNodeIds), [highlightNodeIds]);

  const applyCamera = useCallback(() => {
    const g = fgRef.current;
    if (!g || graphData.nodes.length === 0) return;

    const ms = reduced || !layoutSettled ? 0 : 400;

    if (focusId) {
      const node = graphData.nodes.find((n) => n.id === focusId);
      if (node && typeof node.x === "number" && typeof node.y === "number") {
        g.centerAt(node.x, node.y, ms);
        g.zoom(2.2, ms);
        return;
      }
    }

    g.zoomToFit(ms, 48);
  }, [focusId, graphData.nodes, layoutSettled, reduced]);

  useImperativeHandle(
    ref,
    () => ({
      flyToNode(nodeId: string) {
        const g = fgRef.current;
        const node = graphData.nodes.find((n) => n.id === nodeId);
        if (!g || !node || typeof node.x !== "number" || typeof node.y !== "number") return;
        g.centerAt(node.x, node.y, reduced ? 0 : 520);
        g.zoom(2.1, reduced ? 0 : 520);
      },
      zoomToFit() {
        applyCamera();
      },
      zoomBy(factor: number) {
        const g = fgRef.current;
        if (!g) return;
        const cur = (g as ForceGraphMethods & { zoom?: () => number }).zoom?.() ?? 1;
        g.zoom(cur * factor, reduced ? 0 : 200);
      },
      reorganize() {
        layoutFrozenRef.current = false;
        setLayoutSettled(reduced);
        centroidTickRef.current = 0;
        nodePositionCacheRef.current.clear();
        didFitRef.current = false;
        releaseFrozenPositions(graphData.nodes);
        setLayoutEpoch((e) => e + 1);
        const g = fgRef.current as (ForceGraphMethods & {
          d3ReheatSimulation?: () => void;
          d3AlphaTarget?: (n: number) => void;
          d3VelocityDecay?: (n: number) => void;
        }) | null;
        g?.d3AlphaTarget?.(0.3);
        g?.d3VelocityDecay?.(0.45);
        g?.d3ReheatSimulation?.();
      },
      getViewport() {
        return { ...viewportRef.current };
      },
      getNodePositions() {
        const out = new Map<string, { x: number; y: number }>();
        for (const n of graphData.nodes) {
          if (typeof n.x === "number" && typeof n.y === "number") out.set(n.id, { x: n.x, y: n.y });
        }
        return out;
      },
    }),
    [applyCamera, graphData.nodes, reduced],
  );

  useEffect(() => {
    const key = `${graphData.nodes.length}:${focusId ?? ""}`;
    if (key === lastFitKey.current) return;
    lastFitKey.current = key;
    didFitRef.current = false;
    setFocusHintConsumed(false);
    lastPannedId.current = null;
  }, [focusId, graphData.nodes.length]);

  useEffect(() => {
    if (!selectedNodeId || selectedNodeId === lastPannedId.current) return;
    const g = fgRef.current;
    if (!g) return;
    const node = graphData.nodes.find((n) => n.id === selectedNodeId);
    if (node && typeof node.x === "number" && typeof node.y === "number") {
      g.centerAt(node.x, node.y, reduced ? 0 : 400);
      lastPannedId.current = selectedNodeId;
    }
  }, [selectedNodeId, graphData.nodes, reduced]);

  useEffect(() => {
    const g = fgRef.current;
    const node = hoverNodeId ? graphData.nodes.find((n) => n.id === hoverNodeId) : null;
    if (!g || !node || typeof node.x !== "number" || typeof node.y !== "number") {
      setHoverScreen(null);
      return;
    }
    const coords = g.graph2ScreenCoords(node.x, node.y);
    if (coords) setHoverScreen({ node, x: coords.x, y: coords.y });
  }, [hoverNodeId, graphData.nodes]);

  useEffect(() => {
    if (reduced || !layoutSettled) return;
    let raf = 0;
    const tick = () => {
      const cur = pointerCurrentRef.current;
      const tgt = pointerTargetRef.current;
      const k = 0.055;
      const prevX = cur.x;
      const prevY = cur.y;
      cur.x += (tgt.x - cur.x) * k;
      cur.y += (tgt.y - cur.y) * k;
      const moved = Math.abs(cur.x - prevX) + Math.abs(cur.y - prevY) > 0.0008;
      if (moved) {
        const g = fgRef.current as (ForceGraphMethods & { refresh?: () => void }) | undefined;
        g?.refresh?.();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [layoutSettled, reduced]);

  const updateCentroid = useCallback((nodes: SimNode[]) => {
    let sx = 0;
    let sy = 0;
    let c = 0;
    for (const n of nodes) {
      if (typeof n.x === "number" && typeof n.y === "number") {
        sx += n.x;
        sy += n.y;
        c += 1;
      }
    }
    if (c > 0) centroidRef.current = { x: sx / c, y: sy / c };
  }, []);

  const nodeColor = useCallback(
    (node: object) => palette.nodes[(node as LedgerGraphNode).kind] ?? "#b8860b",
    [palette.nodes],
  );

  const linkRank = useCallback(
    (link: LedgerGraphLink): "rest" | "rank1" | "rank2" | "focus" => {
      if (spotlightActive && spotlightCenterId) {
        const sid = linkEndpointId(link.source as string | { id?: string });
        const tid = linkEndpointId(link.target as string | { id?: string });
        const lr = linkSpotlightRank(
          spotlightDist.get(sid),
          spotlightDist.get(tid),
          focusDepth,
        );
        if (lr === "focus") return "focus";
        if (lr === "rank1") return "rank1";
        if (lr === "rank2") return "rank2";
        return "rest";
      }
      if (!rankCenterId) return "rest";
      const sid = linkEndpointId(link.source as string | { id?: string });
      const tid = linkEndpointId(link.target as string | { id?: string });
      if (sid === rankCenterId || tid === rankCenterId) return "rank1";
      const s1 = rank1Set.has(sid);
      const t1 = rank1Set.has(tid);
      const s2 = rank2Set.has(sid);
      const t2 = rank2Set.has(tid);
      if ((s1 && t2) || (s2 && t1) || (s2 && t2)) return "rank2";
      return "rest";
    },
    [
      focusDepth,
      rank1Set,
      rank2Set,
      rankCenterId,
      spotlightActive,
      spotlightCenterId,
      spotlightDist,
    ],
  );

  const paintNeuralLink = useCallback(
    (link: object, ctx: CanvasRenderingContext2D, globalScale: number) => {
      globalScalePaintRef.current = globalScale;
      const zoomTier = cortexZoomTier(globalScale);
      const l = link as LedgerGraphLink;
      const source = resolveLinkNode(l.source as string | SimNode, nodeByIdRef.current);
      const target = resolveLinkNode(l.target as string | SimNode, nodeByIdRef.current);
      if (
        !source ||
        !target ||
        typeof source.x !== "number" ||
        typeof source.y !== "number" ||
        typeof target.x !== "number" ||
        typeof target.y !== "number"
      ) {
        return;
      }

      const srcPt = { x: source.x, y: source.y };
      const tgtPt = { x: target.x, y: target.y };
      const srcColor = palette.nodes[source.kind] ?? "#b8860b";
      const tgtColor = palette.nodes[target.kind] ?? "#b8860b";
      const rank = linkRank(l);
      let baseOpacity =
        rank === "focus" || rank === "rank1"
          ? 0.85
          : rank === "rank2"
            ? 0.35
            : linkOpacityForTier(zoomTier, 0.16);
      if (spotlightActive && rank === "rest") baseOpacity = 0.1;
      if (resonanceMode && rankCenterId) {
        baseOpacity = rank === "rank1" || rank === "focus" ? 1 : rank === "rank2" ? 0.35 : 0.1;
      }
      if (impactSimulationNodeId && rank === "rest") baseOpacity *= 0.22;
      if (intersectionHighlightIds && intersectionHighlightIds.size > 0) {
        const sid = linkEndpointId(l.source as string | { id?: string });
        const tid = linkEndpointId(l.target as string | { id?: string });
        if (!intersectionHighlightIds.has(sid) || !intersectionHighlightIds.has(tid)) {
          baseOpacity *= 0.12;
        }
      }
      const curve = l.curvature ?? LINK_CURVE_MAIN;
      const mainCp = quadraticControl(srcPt, tgtPt, curve);
      const catColor = CATEGORY_COLORS[l.category] ?? srcColor;
      const dendCp = quadraticControl(srcPt, tgtPt, LINK_CURVE_DENDRITE);

      const simSrc =
        impactSimulationNodeId && rank !== "rest"
          ? rank === "rank1"
            ? "#ef4444"
            : "#f59e0b"
          : srcColor;
      const simTgt =
        impactSimulationNodeId && rank !== "rest"
          ? rank === "rank1"
            ? "#ef4444"
            : "#f59e0b"
          : tgtColor;
      const grad = ctx.createLinearGradient(srcPt.x, srcPt.y, tgtPt.x, tgtPt.y);
      grad.addColorStop(0, hexAlpha(simSrc, baseOpacity));
      grad.addColorStop(1, hexAlpha(simTgt, baseOpacity));

      const lineW =
        (rank === "focus" || rank === "rank1"
          ? 1.8
          : rank === "rank2"
            ? 1.1
            : 0.55 + l.weight * 0.85) / globalScale;
      ctx.strokeStyle = grad;
      ctx.lineWidth = lineW;
      if (l.certainty === "RUMOR") {
        ctx.setLineDash([5 / globalScale, 5 / globalScale]);
      } else {
        ctx.setLineDash([]);
      }
      strokeQuadratic(ctx, srcPt, mainCp, tgtPt);
      ctx.setLineDash([]);

      const sid = linkEndpointId(l.source as string | { id?: string });
      const tid = linkEndpointId(l.target as string | { id?: string });
      const linkIncidentsSpotlight =
        spotlightActive &&
        spotlightCenterId &&
        (sid === spotlightCenterId || tid === spotlightCenterId);

      const mid = pointOnQuadratic(srcPt, mainCp, tgtPt, 0.5);
      const size = canvasSizeRef.current;
      const inViewport = isPointInGraphViewport(
        mid.x,
        mid.y,
        viewportRef.current,
        size.width,
        size.height,
      );

      if (l.observationCount > 1 && (linkIncidentsSpotlight || globalScale >= 1.4)) {
        ctx.font = `${Math.max(7, 9 / globalScale)}px monospace`;
        ctx.fillStyle = hexAlpha(catColor, 0.95);
        ctx.fillText(`×${l.observationCount}`, mid.x + 2, mid.y - 2);
      }

      ctx.strokeStyle = hexAlpha(srcColor, baseOpacity * 0.55);
      ctx.lineWidth = 0.5 / globalScale;
      strokeQuadratic(ctx, srcPt, dendCp, tgtPt);

      if (linkIncidentsSpotlight && inViewport) {
        spotlightEdgeLabelsRef.current.push({
          text: l.label ?? shortEdgeLabel(l.category),
          x: mid.x,
          y: mid.y - 5 / globalScale,
          color: catColor,
        });
      }
      const showEdgeZoom =
        !spotlightActive && globalScale >= 2.2 && inViewport && zoomTier >= 3 && rank === "rest";
      if (showEdgeZoom) {
        const edgeLabel = l.label ?? shortEdgeLabel(l.category);
        ctx.font = `${Math.max(7, 8 / globalScale)}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const metrics = ctx.measureText(edgeLabel);
        const blockW = metrics.width + 6 / globalScale;
        const blockH = Math.max(8, 10 / globalScale);
        const placed = tryPlaceEdgeLabelRect(
          mid.x - blockW / 2,
          mid.y - blockH / 2 - 5 / globalScale,
          blockW,
          blockH,
          120,
          labelPlacedRef.current,
          edgeLabelCountRef.current,
        );
        if (placed) {
          ctx.fillStyle = hexAlpha(catColor, 0.72);
          ctx.fillText(edgeLabel, placed.x + blockW / 2, placed.y + blockH / 2);
        }
        ctx.textAlign = "left";
      }

      if (!reduced && layoutSettled && spotlightActive && rank === "rank1") {
        const now = performance.now();
        const phase0 = linkImpulsePhase(l.id);
        const period = 1200;
        const t = ((now / period + phase0) % 1);
        const head = pointOnQuadratic(srcPt, mainCp, tgtPt, t);
        const tailT = Math.max(0, t - 0.08);
        const tail = pointOnQuadratic(srcPt, mainCp, tgtPt, tailT);
        const impulseGrad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        impulseGrad.addColorStop(0, hexAlpha("#fff8e8", 0));
        impulseGrad.addColorStop(1, hexAlpha("#ffe4a8", 0.55));
        ctx.strokeStyle = impulseGrad;
        ctx.lineWidth = 2 / globalScale;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(head.x, head.y);
        ctx.stroke();
      }
    },
    [
      focusDepth,
      impactSimulationNodeId,
      intersectionHighlightIds,
      linkRank,
      palette.nodes,
      layoutSettled,
      reduced,
      resonanceMode,
      rankCenterId,
      spotlightActive,
      spotlightCenterId,
    ],
  );

  const paintNeuralNode = useCallback(
    (node: object, ctx: CanvasRenderingContext2D, globalScale: number) => {
      globalScalePaintRef.current = globalScale;
      const zoomTier = cortexZoomTier(globalScale);
      const n = node as SimNode;
      if (typeof n.x !== "number" || typeof n.y !== "number") return;

      const z = n.z ?? 0;
      const parallax = 8 * z;
      const ptr = pointerCurrentRef.current;
      const px = n.x + ptr.x * parallax;
      const py = n.y + ptr.y * parallax;
      const scale = depthScaleFromZ(z);
      let clarity = clarityFromZ(z);

      const degree = degreeMap.get(n.id) ?? 0;
      const isHovered = hoverNodeId === n.id;
      const emphasized = activeNodeId === n.id || highlightSet.has(n.id);
      const spotDist = spotlightCenterId ? spotlightDist.get(n.id) : undefined;
      const spotTier = spotlightActive
        ? spotlightTier(spotDist, focusDepth)
        : null;

      if (spotlightActive && spotTier !== null) {
        if (spotTier === 3) clarity = 0.1;
        else if (spotTier === 2) clarity = 0.75;
        else if (spotTier === 1) clarity = 1;
        else clarity = 1;
      }

      let kindColor = palette.nodes[n.kind] ?? "#b8860b";
      const simCenter = impactSimulationNodeId === n.id;
      const simRank1 = impactSimulationNodeId ? rank1Set.has(n.id) && !simCenter : false;
      const simRank2 = impactSimulationNodeId ? rank2Set.has(n.id) : false;
      if (impactSimulationNodeId) {
        if (simCenter || simRank1) kindColor = "#ef4444";
        else if (simRank2) kindColor = "#f59e0b";
        else clarity *= 0.22;
      }
      if (resonanceMode && rankCenterId) {
        if (n.id === rankCenterId) clarity = 1;
        else if (rank1Set.has(n.id)) clarity = 0.45;
        else if (rank2Set.has(n.id)) clarity = 0.15;
        else clarity = 0.08;
      }
      if (intersectionHighlightIds && intersectionHighlightIds.size > 0 && !intersectionHighlightIds.has(n.id)) {
        clarity *= 0.1;
      }

      if (zoomTier === 1 && !emphasized && !isHovered && !isPivotHub(n, degree)) {
        clarity *= 0.65;
      }

      const phase = nodePhase(n.id);
      const breath =
        reduced || !layoutSettled ? 1 : 0.82 + 0.18 * Math.sin(performance.now() * 0.0025 + phase);
      const auraBase = emphasized ? 18 : 12;
      const auraRadius = auraBase * breath * scale * (emphasized ? 1.15 : 1);
      const auraInner = hexAlpha(kindColor, (emphasized ? 0.42 : 0.18) * clarity);
      const auraOuter = hexAlpha(kindColor, 0);

      const aura = ctx.createRadialGradient(px, py, 0, px, py, auraRadius);
      aura.addColorStop(0, auraInner);
      aura.addColorStop(0.55, hexAlpha(kindColor, (emphasized ? 0.12 : 0.05) * clarity));
      aura.addColorStop(1, auraOuter);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(px, py, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      const r = somaRadius(degree) * scale;
      const specX = px - 0.3 * r;
      const specY = py - 0.3 * r;
      const somaGrad = ctx.createRadialGradient(specX, specY, 0, px, py, r);
      somaGrad.addColorStop(0, hexAlpha("#fff8ef", 0.9 * clarity));
      somaGrad.addColorStop(0.35, kindColor);
      somaGrad.addColorStop(1, hexAlpha(kindColor, 0.35));
      ctx.fillStyle = somaGrad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = emphasized ? hexAlpha("#ffffff", clarity) : hexAlpha("#f0ebe3", 0.65 * clarity);
      ctx.lineWidth = 1 / globalScale;
      ctx.stroke();

      if (spotTier === 0) {
        const gold = hexAlpha("#FBBF24", 0.55 * (reduced ? 1 : breath));
        ctx.strokeStyle = gold;
        ctx.lineWidth = 2.4 / globalScale;
        ctx.beginPath();
        ctx.arc(px, py, r + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (emphasized) {
        drawLockReticle(ctx, px, py, r, spotTier === 0 ? "#FBBF24" : kindColor);
      }

      if (viewMode === "clusters" && n.kind === "group") {
        const haloR = 95 * scale;
        const tcol = kindColor;
        const tgrad = ctx.createRadialGradient(px, py, r, px, py, haloR);
        tgrad.addColorStop(0, hexAlpha(tcol, 0.07));
        tgrad.addColorStop(1, hexAlpha(tcol, 0));
        ctx.fillStyle = tgrad;
        ctx.beginPath();
        ctx.arc(px, py, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (n.meta.territoryEnabled && n.meta.territoryColor) {
        const tcol = n.meta.territoryColor;
        const tr = 36 * scale;
        const tgrad = ctx.createRadialGradient(px, py, 0, px, py, tr);
        tgrad.addColorStop(0, hexAlpha(tcol, 0.05));
        tgrad.addColorStop(1, hexAlpha(tcol, 0));
        ctx.fillStyle = tgrad;
        ctx.beginPath();
        ctx.arc(px, py, tr, 0, Math.PI * 2);
        ctx.fill();
      }

      const alert = n.meta.alertLevel;
      if (alert === "WATCH" || alert === "CRITICAL") {
        const pulse = reduced ? 1 : 0.7 + 0.3 * Math.sin(performance.now() * 0.004);
        ctx.strokeStyle = alert === "CRITICAL" ? hexAlpha("#ef4444", 0.9 * pulse) : hexAlpha("#f59e0b", 0.85 * pulse);
        ctx.lineWidth = 1.2 / globalScale;
        ctx.beginPath();
        ctx.arc(px, py, r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      const showLabel = shouldPaintNodeLabel({
        globalScale,
        tier: zoomTier,
        node: n,
        degree,
        emphasized,
        hovered: isHovered,
        spotlightActive,
        spotlightDistance: spotDist ?? null,
        focusDepth,
      });

      const spotlightLabel = spotlightLabelsRef.current.get(n.id);
      if (spotlightLabel) {
        // Nom dessiné en fin d'image, avec la couleur du mode en cours.
        spotlightLabel.color = kindColor;
      } else if (showLabel && n.label) {
        // Au-delà des voisins directs, les noms s'effacent sans réserver de place.
        const faded = spotlightActive && spotDist !== 1 && !emphasized;
        const labelAlpha = (faded ? 0.15 : 1) * clarity;
        const fontSize = Math.min(13, Math.max(8, 10 / globalScale));
        ctx.font = `${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
        const cx = centroidRef.current.x;
        const cy = centroidRef.current.y;
        let ux = px - cx;
        let uy = py - cy;
        const len = Math.hypot(ux, uy) || 1;
        ux /= len;
        uy /= len;
        const baseLabelX = px + ux * (r + 10);
        const baseLabelY = py + uy * (r + 10);
        const glyphSize = Math.max(9, 11 / globalScale);
        const text = n.label;
        const metrics = ctx.measureText(text);
        const blockW = glyphSize + 4 / globalScale + metrics.width;
        const blockH = fontSize + 4 / globalScale;
        const priority = labelPriority({
          node: n,
          degree,
          emphasized,
          hovered: isHovered,
          spotlightDistance: spotDist ?? null,
        });

        let labelX = baseLabelX - blockW / 2;
        let labelY = baseLabelY - blockH / 2;
        let drawLabel = true;

        if (!emphasized && !faded) {
          const resolved = resolveLabelOffset(
            labelX,
            labelY,
            blockW,
            blockH,
            priority,
            labelPlacedRef.current,
            minLabelPriorityToShow(zoomTier, degree),
            spotlightActive ? [1, 2, 3] : undefined,
          );
          if (!resolved) drawLabel = false;
          else {
            labelX = resolved.x;
            labelY = resolved.y;
          }
        }

        if (drawLabel) {
          const startX = labelX;
          const midY = labelY + blockH / 2;
          drawLedgerKindGlyph(
            ctx,
            n.kind as LedgerNodeKind,
            startX + glyphSize / 2,
            midY,
            glyphSize,
            faded ? hexAlpha(kindColor, labelAlpha) : kindColor,
            globalScale,
          );
          ctx.shadowColor = "rgba(0,0,0,0.85)";
          ctx.shadowBlur = 4 / globalScale;
          ctx.fillStyle = `rgba(240, 235, 227, ${0.92 * labelAlpha})`;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(text, startX + glyphSize + 4 / globalScale, midY);

          if (zoomTier === 4) {
            const sub = nodeSubMetaLine(n);
            if (sub && sub !== text) {
              ctx.font = `${Math.max(6, 7 / globalScale)}px "JetBrains Mono", ui-monospace, monospace`;
              ctx.fillStyle = `rgba(180, 175, 168, ${0.85 * labelAlpha})`;
              ctx.fillText(sub, startX + glyphSize + 4 / globalScale, midY + fontSize * 0.95);
            }
          }
          ctx.shadowBlur = 0;
        }
      }
    },
    [
      activeNodeId,
      degreeMap,
      focusDepth,
      highlightSet,
      hoverNodeId,
      palette.nodes,
      impactSimulationNodeId,
      layoutSettled,
      rank1Set,
      rank2Set,
      reduced,
      resonanceMode,
      rankCenterId,
      intersectionHighlightIds,
      spotlightActive,
      spotlightCenterId,
      spotlightDist,
      viewMode,
      minLabelPriorityToShow,
    ],
  );

  const paintPointerArea = useCallback((node: object, color: string, ctx: CanvasRenderingContext2D) => {
    const n = node as SimNode;
    if (typeof n.x !== "number" || typeof n.y !== "number") return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 11, 0, Math.PI * 2);
    ctx.fill();
  }, []);

  useEffect(() => {
    graphData.nodes.sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
  }, [graphData.nodes, layoutEpoch]);

  const onEngineTick = useCallback(() => {
    centroidTickRef.current += 1;
    if (centroidTickRef.current % 14 === 0) {
      updateCentroid(graphData.nodes);
    }
  }, [graphData.nodes, updateCentroid]);

  const handlePointerMove = useCallback((e: { clientX: number; clientY: number; currentTarget: HTMLDivElement }) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  }, []);

  const resetPointer = useCallback(() => {
    pointerTargetRef.current = { x: 0, y: 0 };
  }, []);

  return (
    <div
      ref={shellRef}
      className={[
        "ledger-constellation-canvas relative h-full min-h-0 w-full flex-1",
        layoutSettled ? "ledger-constellation-canvas--settled" : "ledger-constellation-canvas--settling",
      ].join(" ")}
      onMouseMove={handlePointerMove}
      onMouseLeave={resetPointer}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
    >
      {hoverScreen && !reduced ? (
        <LedgerNodeHologram
          node={hoverScreen.node}
          degree={degreeMap.get(hoverScreen.node.id) ?? 0}
          screenX={hoverScreen.x}
          screenY={hoverScreen.y}
        />
      ) : null}
      {hoverLink ? (
        <div
          className="pointer-events-none absolute z-30 max-w-[14rem] rounded border border-[var(--ledger-border)] bg-black/75 px-2 py-1 text-[10px] text-[var(--ledger-text)] backdrop-blur-md"
          style={{ left: hoverLink.x + 10, top: hoverLink.y + 10 }}
        >
          {hoverLink.link.label ?? hoverLink.link.category}
          {hoverLink.link.certainty === "RUMOR" ? " · rumeur" : ""}
          {hoverLink.link.observationCount > 1 ? ` · ×${hoverLink.link.observationCount}` : ""}
        </div>
      ) : null}
      <ForceGraph2D
        ref={fgRef}
        width={canvasSize.width}
        height={canvasSize.height}
        graphData={graphDataWithCurvature}
        backgroundColor="rgba(5,5,6,0)"
        nodeId="id"
        nodeColor={nodeColor}
        nodeVal={() => 1}
        nodeRelSize={1}
        linkColor={() => "rgba(0,0,0,0)"}
        linkWidth={0}
        linkDirectionalParticles={() => 0}
        linkCanvasObject={paintNeuralLink}
        linkCanvasObjectMode={() => "replace"}
        nodeCanvasObject={paintNeuralNode}
        nodeCanvasObjectMode={() => "replace"}
        nodePointerAreaPaint={paintPointerArea}
        autoPauseRedraw={reduced}
        onNodeHover={(node: object | null) => {
          const n = node as LedgerGraphNode | null;
          if (n?.id) setFocusHintConsumed(true);
          setHoverNodeId(n?.id ?? null);
          if (!n) setHoverScreen(null);
        }}
        onLinkHover={(link: object | null) => {
          const g = fgRef.current;
          const l = link as (LedgerGraphLink & { source?: SimNode; target?: SimNode }) | null;
          if (!g || !l) {
            if (!link) setHoverLink(null);
            return;
          }
          const source = resolveLinkNode(l.source as string | SimNode, nodeByIdRef.current);
          const target = resolveLinkNode(l.target as string | SimNode, nodeByIdRef.current);
          if (!source || !target || typeof source.x !== "number" || typeof target.x !== "number") {
            setHoverLink(null);
            return;
          }
          const mid = {
            x: (source.x + target.x) / 2,
            y: ((source.y ?? 0) + (target.y ?? 0)) / 2,
          };
          const coords = g.graph2ScreenCoords(mid.x, mid.y);
          if (coords) setHoverLink({ link: l, x: coords.x, y: coords.y });
        }}
        onEngineTick={onEngineTick}
        onRenderFramePre={(ctx, globalScale) => {
          labelPlacedRef.current = [];
          edgeLabelCountRef.current.n = 0;
          spotlightEdgeLabelsRef.current = [];
          spotlightLabelsRef.current.clear();
          // Place du nom mis en avant réservée avant tout le reste, sous le nœud.
          for (const id of new Set([spotlightCenterId, hoverNodeId])) {
            const n = id ? nodeByIdRef.current.get(id) : undefined;
            if (!n?.label || typeof n.x !== "number" || typeof n.y !== "number") continue;
            const z = n.z ?? 0;
            const ptr = pointerCurrentRef.current;
            const r = somaRadius(degreeMap.get(n.id) ?? 0) * depthScaleFromZ(z);
            const label: SpotlightLabel = {
              text: n.label,
              x: n.x + ptr.x * 8 * z,
              y: n.y + ptr.y * 8 * z + r + 8 / globalScale,
              kind: n.kind as LedgerNodeKind,
              color: palette.nodes[n.kind] ?? "#b8860b",
            };
            ctx.save();
            const box = spotlightLabelBox(ctx, label, globalScale);
            ctx.restore();
            spotlightLabelsRef.current.set(n.id, label);
            labelPlacedRef.current.push({ x: box.left, y: label.y, w: box.width, h: box.height, priority: 1000 });
          }
        }}
        onRenderFramePost={(ctx, globalScale) => {
          paintSpotlightEdgeLabels(ctx, spotlightEdgeLabelsRef.current, labelPlacedRef.current, globalScale);
          for (const label of spotlightLabelsRef.current.values()) paintSpotlightLabel(ctx, label, globalScale);
        }}
        onZoom={(transform: { k: number; x: number; y: number }) => {
          viewportRef.current = { k: transform.k, x: transform.x, y: transform.y };
          globalScalePaintRef.current = transform.k;
          cancelAnimationFrame(viewportNotifyRaf.current);
          viewportNotifyRaf.current = requestAnimationFrame(() => {
            onViewportChange?.(viewportRef.current);
          });
        }}
        warmupTicks={layoutFrozenRef.current || reduced ? 0 : 80}
        cooldownTicks={layoutFrozenRef.current || reduced ? 0 : 120}
        d3AlphaDecay={layoutFrozenRef.current || reduced ? 1 : 0.028}
        d3VelocityDecay={layoutFrozenRef.current ? 1 : 0.45}
        enableZoomInteraction
        enablePanInteraction
        onEngineStop={() => {
          updateCentroid(graphData.nodes);
          for (const n of graphData.nodes) {
            if (typeof n.x === "number" && typeof n.y === "number") {
              nodePositionCacheRef.current.set(n.id, { x: n.x, y: n.y });
              if (layoutFrozenRef.current) {
                n.fx = n.x;
                n.fy = n.y;
              }
            }
          }
          if (!layoutFrozenRef.current) {
            layoutFrozenRef.current = true;
            const g = fgRef.current as (ForceGraphMethods & {
              d3AlphaTarget?: (n: number) => void;
              d3VelocityDecay?: (n: number) => void;
            }) | undefined;
            g?.d3AlphaTarget?.(0);
            g?.d3VelocityDecay?.(1);
          }
          setLayoutSettled(true);
          if (didFitRef.current) return;
          didFitRef.current = true;
          applyCamera();
        }}
        onNodeClick={(node: object) => {
          setFocusHintConsumed(true);
          onNodeClick(node as LedgerGraphNode);
        }}
        onBackgroundClick={() => {
          setFocusHintConsumed(true);
          onBackgroundClick?.();
        }}
        enableNodeDrag={!reduced && !linkPickActive}
      />
    </div>
  );
});