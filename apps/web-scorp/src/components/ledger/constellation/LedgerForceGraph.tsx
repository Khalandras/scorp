"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { ForceGraphMethods } from "react-force-graph-2d";
import { useLedgerGraphPalette } from "@/components/ledger/constellation/useLedgerGraphPalette";
import { useReducedMotion } from "@/components/ledger/constellation/useReducedMotion";
import type { LedgerGraphLink, LedgerGraphNode } from "@/lib/ledger/ledger-graph";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

type GraphData = { nodes: LedgerGraphNode[]; links: LedgerGraphLink[] };

type SimNode = LedgerGraphNode & { x?: number; y?: number };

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
  const palette = useLedgerGraphPalette();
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

  useEffect(() => {
    const g = fgRef.current;
    if (!g) return;
    const charge = g.d3Force("charge") as unknown as { strength?: (v: number) => void };
    charge?.strength?.(-85);
    const center = g.d3Force("center") as unknown as { strength?: (v: number) => void };
    center?.strength?.(0.15);
  }, [graphData]);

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
    (node: object) => {
      const n = node as LedgerGraphNode;
      if (highlightSet.has(n.id)) return "#ffffff";
      return palette.nodes[n.kind] ?? "#b8860b";
    },
    [highlightSet, palette.nodes],
  );

  const nodeVal = useCallback((node: object) => 4 + (node as LedgerGraphNode).heat * 10, []);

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
    (link: object) => {
      const l = link as LedgerGraphLink;
      return palette.links[l.kind] ?? "#b8860b";
    },
    [palette.links],
  );

  return (
    <div className="ledger-constellation-canvas h-full min-h-0 w-full">
      <ForceGraph2D
        ref={fgRef}
        graphData={graphData}
        backgroundColor="rgba(5,5,6,0)"
        nodeId="id"
        nodeLabel="label"
        nodeColor={nodeColor}
        nodeVal={nodeVal}
        nodeRelSize={linkPickActive ? 6 : 5}
        linkColor={linkColorWithAlpha}
        linkWidth={(link: object) => 0.6 + (link as LedgerGraphLink).weight}
        linkDirectionalParticles={reduced ? 0 : 2}
        linkDirectionalParticleSpeed={0.004}
        linkDirectionalParticleWidth={2}
        linkDirectionalParticleColor={particleColor}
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