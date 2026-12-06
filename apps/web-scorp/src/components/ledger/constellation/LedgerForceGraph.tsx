"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ForceGraphMethods } from "react-force-graph-2d";
import { useLedgerGraphPalette } from "@/components/ledger/constellation/useLedgerGraphPalette";
import { useReducedMotion } from "@/components/ledger/constellation/useReducedMotion";
import type { LedgerGraphLink, LedgerGraphNode } from "@/lib/ledger/ledger-graph";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

type GraphData = { nodes: LedgerGraphNode[]; links: LedgerGraphLink[] };

type SimNode = LedgerGraphNode & { x?: number; y?: number; vx?: number; vy?: number };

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
  const cols = Math.max(1, Math.ceil(Math.sqrt(orphans.length)));
  orphans.forEach((n, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    n.x = (col - (cols - 1) / 2) * 90;
    n.y = (row - (cols - 1) / 2) * 90 - 40;
  });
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

function nodePhase(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return (h % 628) / 100;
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

export function LedgerForceGraph({
  data,
  focusId,
  onNodeClick,
  highlightNodeIds,
  linkPickActive,
}: {
  data: GraphData;
  focusId: string | null;
  onNodeClick: (node: LedgerGraphNode) => void;
  highlightNodeIds: string[];
  linkPickActive: boolean;
}) {
  const reduced = useReducedMotion();
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);
  const palette = useLedgerGraphPalette();
  const activeNodeId = focusId ?? hoverNodeId;
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined);
  const lastFitKey = useRef("");
  const didFitRef = useRef(false);

  const graphData = useMemo(() => {
    const nodes: SimNode[] = data.nodes.map((n) => ({ ...n }));
    const links = data.links.map((l) => ({
      ...l,
      source: l.source,
      target: l.target,
    }));
    seedOrphanPositions(nodes, links);
    return { nodes, links };
  }, [data]);

  const degreeMap = useMemo(() => buildDegreeMap(graphData.links), [graphData.links]);

  const neighborSet = useMemo(
    () => buildNeighborSet(activeNodeId, graphData.links),
    [activeNodeId, graphData.links],
  );

  useEffect(() => {
    const g = fgRef.current;
    if (!g) return;

    const link = g.d3Force("link") as unknown as {
      distance?: (value: number) => void;
    };
    link?.distance?.(42);

    const charge = g.d3Force("charge") as unknown as { strength?: (v: number) => void };
    charge?.strength?.(-85);

    const center = g.d3Force("center") as unknown as { strength?: (v: number) => void };
    center?.strength?.(0.12);

    g.d3Force("orphanRing", forceOrphanRing(degreeMap, 220, 0.035) as never);
  }, [graphData, degreeMap]);

  const highlightSet = useMemo(() => new Set(highlightNodeIds), [highlightNodeIds]);

  const applyCamera = useCallback(() => {
    const g = fgRef.current;
    if (!g || graphData.nodes.length === 0) return;

    const ms = reduced ? 0 : 400;

    if (focusId) {
      const node = graphData.nodes.find((n) => n.id === focusId);
      if (node && typeof node.x === "number" && typeof node.y === "number") {
        g.centerAt(node.x, node.y, ms);
        g.zoom(2.2, ms);
        return;
      }
    }

    g.zoomToFit(ms, 48);
  }, [focusId, graphData.nodes, reduced]);

  useEffect(() => {
    const key = `${graphData.nodes.length}:${focusId ?? ""}`;
    if (key === lastFitKey.current) return;
    lastFitKey.current = key;
    didFitRef.current = false;
  }, [focusId, graphData.nodes.length]);

  const nodeColor = useCallback(
    (node: object) => palette.nodes[(node as LedgerGraphNode).kind] ?? "#b8860b",
    [palette.nodes],
  );

  const linkColorWithAlpha = useCallback(
    (link: object) => {
      const l = link as LedgerGraphLink;
      const hex = palette.links[l.kind] ?? "#b8860b";
      if (hex.startsWith("#") && hex.length === 7) {
        return `${hex}b3`;
      }
      return "rgba(184, 134, 11, 0.45)";
    },
    [palette.links],
  );

  const particleColor = useCallback(
    (link: object) => palette.links[(link as LedgerGraphLink).kind] ?? "#b8860b",
    [palette.links],
  );

  const isLinkActive = useCallback(
    (link: LedgerGraphLink) => {
      if (!activeNodeId) return false;
      const sid = linkEndpointId(link.source as string | { id?: string });
      const tid = linkEndpointId(link.target as string | { id?: string });
      return sid === activeNodeId || tid === activeNodeId;
    },
    [activeNodeId],
  );

  const linkDirectionalParticlesCount = useCallback(
    (link: object) => {
      if (reduced) return 0;
      return isLinkActive(link as LedgerGraphLink) ? 4 : 1;
    },
    [isLinkActive, reduced],
  );

  const linkDirectionalParticleSpeedFor = useCallback(
    (link: object) => {
      if (reduced) return 0;
      return isLinkActive(link as LedgerGraphLink) ? 0.012 : 0.003;
    },
    [isLinkActive, reduced],
  );

  const linkDirectionalParticleWidthFor = useCallback(
    (link: object) => (isLinkActive(link as LedgerGraphLink) ? 3.6 : 1.6),
    [isLinkActive],
  );

  const paintNeuralNode = useCallback(
    (node: object, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const n = node as SimNode;
      if (typeof n.x !== "number" || typeof n.y !== "number") return;

      const degree = degreeMap.get(n.id) ?? 0;
      const kindColor = palette.nodes[n.kind] ?? "#b8860b";
      const emphasized =
        activeNodeId === n.id ||
        highlightSet.has(n.id) ||
        (focusId !== null && n.id === focusId);
      const phase = nodePhase(n.id);
      const breath = reduced
        ? 1
        : 0.82 + 0.18 * Math.sin(performance.now() * 0.0025 + phase);
      const auraBase = emphasized ? 18 : 12;
      const auraRadius = auraBase * breath * (emphasized ? 1.15 : 1);
      const auraInner = hexAlpha(kindColor, emphasized ? 0.42 : 0.18);
      const auraOuter = hexAlpha(kindColor, 0);

      const aura = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, auraRadius);
      aura.addColorStop(0, auraInner);
      aura.addColorStop(0.55, hexAlpha(kindColor, emphasized ? 0.12 : 0.05));
      aura.addColorStop(1, auraOuter);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(n.x, n.y, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      const r = somaRadius(degree);
      ctx.fillStyle = kindColor;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = emphasized ? "#ffffff" : hexAlpha("#f0ebe3", 0.65);
      ctx.lineWidth = 1 / globalScale;
      ctx.stroke();

      if (emphasized || activeNodeId === n.id) {
        drawLockReticle(ctx, n.x, n.y, r, kindColor);
      }

      const showLabel =
        globalScale > 1.35 ||
        degree >= 3 ||
        emphasized ||
        neighborSet.has(n.id) ||
        highlightSet.has(n.id);

      if (showLabel && n.label) {
        const fontSize = Math.max(8, 10 / globalScale);
        ctx.font = `${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillStyle = "rgba(240, 235, 227, 0.85)";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(n.label, n.x, n.y + r + 4 / globalScale);
      }
    },
    [
      activeNodeId,
      degreeMap,
      focusId,
      highlightSet,
      neighborSet,
      palette.nodes,
      reduced,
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

  return (
    <div className="ledger-constellation-canvas h-full min-h-0 w-full">
      <ForceGraph2D
        ref={fgRef}
        graphData={graphData}
        backgroundColor="rgba(5,5,6,0)"
        nodeId="id"
        nodeLabel="label"
        nodeColor={nodeColor}
        nodeVal={() => 1}
        nodeRelSize={1}
        linkColor={linkColorWithAlpha}
        linkWidth={(link: object) => 0.55 + (link as LedgerGraphLink).weight * 0.85}
        linkCurvature={0.16}
        linkDirectionalParticles={linkDirectionalParticlesCount}
        linkDirectionalParticleSpeed={linkDirectionalParticleSpeedFor}
        linkDirectionalParticleWidth={linkDirectionalParticleWidthFor}
        linkDirectionalParticleColor={particleColor}
        nodeCanvasObject={paintNeuralNode}
        nodeCanvasObjectMode={() => "replace"}
        nodePointerAreaPaint={paintPointerArea}
        autoPauseRedraw={reduced}
        onNodeHover={(node: object | null) => {
          const n = node as LedgerGraphNode | null;
          setHoverNodeId(n?.id ?? null);
        }}
        warmupTicks={reduced ? 0 : 80}
        cooldownTicks={reduced ? 0 : 120}
        d3AlphaDecay={reduced ? 1 : 0.028}
        d3VelocityDecay={0.45}
        enableZoomInteraction
        enablePanInteraction
        onEngineStop={() => {
          if (didFitRef.current) return;
          didFitRef.current = true;
          applyCamera();
        }}
        onNodeClick={(node: object) => onNodeClick(node as LedgerGraphNode)}
        enableNodeDrag={!reduced && !linkPickActive}
      />
    </div>
  );
}