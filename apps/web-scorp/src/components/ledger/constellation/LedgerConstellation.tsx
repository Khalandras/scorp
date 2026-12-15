"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { exportCortexBriefingPng } from "@/lib/ledger/export-cortex-briefing-png";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LedgerForceGraph,
  type CortexViewport,
  type LedgerForceGraphHandle,
} from "@/components/ledger/constellation/LedgerForceGraph";
import { cortexZoomTier as resolveCortexZoomTier } from "@/lib/ledger/cortex-zoom-tiers";
import { LedgerCommandChrome } from "@/components/ledger/constellation/LedgerCommandChrome";
import { LedgerIngestDrawer } from "@/components/ledger/constellation/LedgerIngestDrawer";
import { LedgerGraphMinimap } from "@/components/ledger/constellation/LedgerGraphMinimap";
import {
  clusterViewFilter,
  filterGraphByHiddenKinds,
  intersectionHighlight,
  type CortexViewMode,
} from "@/lib/ledger/ledger-graph-view";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import {
  LedgerRightPanel,
  type PanelMode,
} from "@/components/ledger/constellation/LedgerRightPanel";
import type { LedgerGraphNode, LedgerGraphPayload } from "@/lib/ledger/ledger-graph";
import {
  LEDGER_UNSEAL_HANDOFF_MS,
  LEDGER_UNSEAL_REVEAL_KEY,
} from "@/lib/ledger-seal-manifest";
import { diffLedgerGraphPulse } from "@/lib/ledger/graph-live-diff";
import { parseNodeId } from "@/lib/ledger/ledger-graph";
import { useReducedMotion } from "@/lib/use-reduced-motion";

function ConstellationInner({ canWrite }: { canWrite: boolean }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState<LedgerGraphPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panelMode, setPanelMode] = useState<PanelMode>("closed");
  const [inspectNode, setInspectNode] = useState<LedgerGraphNode | null>(null);
  const [linkNodeA, setLinkNodeA] = useState<LedgerGraphNode | null>(null);
  const [linkNodeB, setLinkNodeB] = useState<LedgerGraphNode | null>(null);
  const [sightingSeedNode, setSightingSeedNode] = useState<LedgerGraphNode | null>(null);
  const [impactSimulationNodeId, setImpactSimulationNodeId] = useState<string | null>(null);
  const [resonanceCenterId, setResonanceCenterId] = useState<string | null>(null);
  const [navHistory, setNavHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [intersectionPick, setIntersectionPick] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [ingestOpen, setIngestOpen] = useState(false);
  const [pulseNodeIds, setPulseNodeIds] = useState<string[]>([]);
  const shiftHeldRef = useRef(false);
  const graphRef = useRef<LedgerForceGraphHandle>(null);
  const reduce = useReducedMotion();
  const [reveal, setReveal] = useState(false);
  const [focusDepth, setFocusDepth] = useState<1 | 2>(2);
  const [cortexViewport, setCortexViewport] = useState<CortexViewport>({ k: 1, x: 0, y: 0 });
  const [mapZoomTier, setMapZoomTier] = useState<1 | 2 | 3 | 4>(2);
  const [nodePositions, setNodePositions] = useState<Map<string, { x: number; y: number }>>(
    () => new Map(),
  );
  const prevViewModeRef = useRef<CortexViewMode>("constellation");

  const queryString = searchParams.toString();

  const viewMode = (searchParams.get("view") as CortexViewMode | null) ?? "constellation";
  const hiddenKinds = useMemo(() => {
    const raw = searchParams.get("hideTypes");
    if (!raw) return new Set<LedgerNodeKind>();
    return new Set(
      raw
        .split(",")
        .map((k) => k.trim())
        .filter((k): k is LedgerNodeKind =>
          ["person", "vehicle", "group", "place", "matter"].includes(k),
        ),
    );
  }, [searchParams]);

  const intersectionMode = searchParams.get("intersection") === "1";

  const displayGraph = useMemo(() => {
    if (!data) return null;
    let nodes = data.nodes;
    let links = data.links;
    if (viewMode === "clusters") {
      const filtered = clusterViewFilter(nodes, links);
      nodes = filtered.nodes;
      links = filtered.links;
    }
    if (hiddenKinds.size > 0) {
      const filtered = filterGraphByHiddenKinds(nodes, links, hiddenKinds);
      nodes = filtered.nodes;
      links = filtered.links;
    }
    return { nodes, links };
  }, [data, hiddenKinds, viewMode]);

  const intersectionSet = useMemo(() => {
    if (!intersectionMode || !intersectionPick || !inspectNode || !displayGraph) return null;
    if (intersectionPick === inspectNode.id) return null;
    return intersectionHighlight(intersectionPick, inspectNode.id, displayGraph.links);
  }, [displayGraph, inspectNode, intersectionMode, intersectionPick]);

  const forceGraphData = useMemo(() => {
    if (!displayGraph) return null;
    return {
      nodes: displayGraph.nodes,
      links: displayGraph.links,
      revision: data?.revision,
    };
  }, [displayGraph, data?.revision]);

  const pushQuery = useCallback(
    (mutate: (p: URLSearchParams) => void) => {
      const next = new URLSearchParams(searchParams.toString());
      mutate(next);
      router.push(`/ledger?${next.toString()}`);
    },
    [router, searchParams],
  );

  useEffect(() => {
    if (reduce) return;
    try {
      if (sessionStorage.getItem(LEDGER_UNSEAL_REVEAL_KEY) === "1") {
        setReveal(true);
        const t = window.setTimeout(() => {
          try {
            sessionStorage.removeItem(LEDGER_UNSEAL_REVEAL_KEY);
          } catch {
            /* ignore */
          }
          setReveal(false);
        }, LEDGER_UNSEAL_HANDOFF_MS.constellationRevealMs);
        return () => window.clearTimeout(t);
      }
    } catch {
      /* ignore */
    }
  }, [reduce]);

  const pulseNewGraphEntities = useCallback((keys: string[]) => {
    if (keys.length === 0) return;
    setPulseNodeIds((prev) => [...new Set([...prev, ...keys])]);
    window.setTimeout(() => {
      setPulseNodeIds((prev) => prev.filter((id) => !keys.includes(id)));
    }, 2600);
  }, []);

  const load = useCallback(
    async (
      queryOverride?: string,
      opts?: { silent?: boolean; pulseDiff?: boolean; skipPulseKeys?: string[] },
    ) => {
      const qs = queryOverride ?? queryString;
      if (!opts?.silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await fetch(`/api/ledger/graph?${qs}`, { credentials: "include" });
        if (!res.ok) {
          if (!opts?.silent) {
            setError(res.status === 404 ? "Accès refusé ou coffre fermé." : "Chargement impossible.");
            setData(null);
          }
          return;
        }
        const json = (await res.json()) as LedgerGraphPayload;
        if (opts?.pulseDiff) {
          setData((prev) => {
            const diff = diffLedgerGraphPulse(prev, json);
            const skip = new Set(opts.skipPulseKeys ?? []);
            const toPulse = diff.createdNodeKeys.filter((id) => !skip.has(id));
            if (toPulse.length > 0) pulseNewGraphEntities(toPulse);
            return json;
          });
        } else {
          setData(json);
        }
      } catch {
        if (!opts?.silent) {
          setError("Réseau indisponible.");
          setData(null);
        }
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [pulseNewGraphEntities, queryString],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Shift") shiftHeldRef.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") shiftHeldRef.current = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    const es = new EventSource("/api/ledger/events", { withCredentials: true });
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as { type?: string };
        if (msg.type === "graph") {
          void load(undefined, { silent: true, pulseDiff: true });
        }
      } catch {
        /* ignore */
      }
    };
    return () => es.close();
  }, [load]);

  useEffect(() => {
    const tick = window.setInterval(() => {
      if (document.hidden) return;
      void fetch("/api/ledger/presence", { method: "POST", credentials: "include" });
    }, 4000);
    return () => window.clearInterval(tick);
  }, []);

  const closePanel = useCallback(() => {
    setPanelMode("closed");
    setInspectNode(null);
    setLinkNodeA(null);
    setLinkNodeB(null);
    setSightingSeedNode(null);
    setResonanceCenterId(null);
    if (viewMode !== "impact") {
      setImpactSimulationNodeId(null);
    }
  }, [viewMode]);

  const onGraphBackgroundClick = useCallback(() => {
    setResonanceCenterId(null);
    if (viewMode !== "impact") {
      setImpactSimulationNodeId(null);
    }
    if (panelMode === "inspect") {
      closePanel();
    }
  }, [panelMode, closePanel, viewMode]);

  const onGraphNodeClick = useCallback(
    (node: LedgerGraphNode) => {
      if (canWrite && shiftHeldRef.current) {
        setInspectNode(null);
        setSightingSeedNode(null);
        if (!linkNodeA) {
          setPanelMode("createLink");
          setLinkNodeA(node);
          return;
        }
        if (linkNodeA.id === node.id) return;
        if (!linkNodeB) {
          setLinkNodeB(node);
          setPanelMode("createLink");
          return;
        }
        return;
      }
      if (panelMode === "createLink") {
        if (!linkNodeA) {
          setLinkNodeA(node);
          return;
        }
        if (linkNodeA.id === node.id) return;
        setLinkNodeB(node);
        return;
      }
      if (intersectionMode) {
        if (!intersectionPick) {
          setIntersectionPick(node.id);
          return;
        }
        if (intersectionPick !== node.id) {
          setResonanceCenterId(null);
          setInspectNode(node);
          setPanelMode("inspect");
        }
        return;
      }
      setIngestOpen(false);
      setResonanceCenterId(node.id);
      setInspectNode(node);
      setPanelMode("inspect");
      setNavHistory((prev) => {
        const trimmed = prev.slice(0, historyIndex + 1);
        const next = [...trimmed, node.id].slice(-20);
        setHistoryIndex(next.length - 1);
        return next;
      });
    },
    [canWrite, panelMode, linkNodeA, linkNodeB, historyIndex, intersectionMode, intersectionPick],
  );

  const navBack = useCallback(() => {
    if (historyIndex <= 0 || !data) return;
    const id = navHistory[historyIndex - 1];
    if (!id) return;
    const node = data.nodes.find((n) => n.id === id) ?? null;
    setHistoryIndex((i) => i - 1);
    setInspectNode(node);
    setResonanceCenterId(id);
    setPanelMode(node ? "inspect" : "closed");
    graphRef.current?.flyToNode(id);
  }, [data, historyIndex, navHistory]);

  const navForward = useCallback(() => {
    if (historyIndex >= navHistory.length - 1 || !data) return;
    const id = navHistory[historyIndex + 1];
    if (!id) return;
    const node = data.nodes.find((n) => n.id === id) ?? null;
    setHistoryIndex((i) => i + 1);
    setInspectNode(node);
    setResonanceCenterId(id);
    setPanelMode(node ? "inspect" : "closed");
    graphRef.current?.flyToNode(id);
  }, [data, historyIndex, navHistory]);

  useEffect(() => {
    if (viewMode === "impact" && inspectNode) {
      setImpactSimulationNodeId(inspectNode.id);
    }
    if (viewMode !== "impact" && !searchParams.get("sim")) {
      setImpactSimulationNodeId(null);
    }
  }, [viewMode, inspectNode, searchParams]);

  useEffect(() => {
    if (prevViewModeRef.current !== "constellation" && viewMode === "constellation") {
      graphRef.current?.reorganize();
    }
    prevViewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNodePositions(new Map(graphRef.current?.getNodePositions() ?? []));
    }, 2200);
    return () => window.clearInterval(id);
  }, [displayGraph?.nodes.length]);

  const setSince = useCallback(
    (since: "all" | "7d" | "24h") => {
      const next = new URLSearchParams(searchParams.toString());
      if (since === "all") next.delete("since");
      else next.set("since", since);
      router.push(`/ledger?${next.toString()}`);
    },
    [router, searchParams],
  );

  const onAddNode = useCallback(() => {
    setInspectNode(null);
    setLinkNodeA(null);
    setLinkNodeB(null);
    setSightingSeedNode(null);
    setPanelMode("createNode");
  }, []);

  const onAddLink = useCallback(() => {
    setInspectNode(null);
    setLinkNodeA(null);
    setLinkNodeB(null);
    setSightingSeedNode(null);
    setPanelMode("createLink");
  }, []);

  useEffect(() => {
    if (!canWrite) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setIngestOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canWrite]);

  const onAddSighting = useCallback(() => {
    setInspectNode(null);
    setLinkNodeA(null);
    setLinkNodeB(null);
    setSightingSeedNode(null);
    setPanelMode("createSighting");
  }, []);

  const onOpenSighting = useCallback((node: LedgerGraphNode | null) => {
    setInspectNode(null);
    setLinkNodeA(null);
    setLinkNodeB(null);
    setSightingSeedNode(node);
    setPanelMode("createSighting");
  }, []);

  const onPickLinkNode = useCallback((slot: "A" | "B", node: LedgerGraphNode | null) => {
    if (slot === "A") setLinkNodeA(node);
    else setLinkNodeB(node);
  }, []);

  const onSaved = useCallback(
    async (focusNodeId?: string) => {
      closePanel();
      let qs = queryString;
      if (focusNodeId) {
        const parsed = parseNodeId(focusNodeId);
        if (parsed) {
          const next = new URLSearchParams();
          next.set("focus", parsed.id);
          next.set("type", parsed.kind);
          qs = next.toString();
          router.replace(`/ledger?${qs}`);
        }
      }
      await load(qs, { silent: true, pulseDiff: true });
    },
    [closePanel, load, queryString, router],
  );

  const handleIngested = useCallback(
    async (result: { focusNodeKey?: string; createdNodeKeys?: string[] }) => {
      const pulse = result.createdNodeKeys?.length
        ? result.createdNodeKeys
        : result.focusNodeKey
          ? [result.focusNodeKey]
          : [];
      if (pulse.length > 0) pulseNewGraphEntities(pulse);
      if (result.focusNodeKey) graphRef.current?.flyToNode(result.focusNodeKey);
      let qs = queryString;
      if (result.focusNodeKey) {
        const parsed = parseNodeId(result.focusNodeKey);
        if (parsed) {
          const next = new URLSearchParams(searchParams.toString());
          next.set("focus", parsed.id);
          next.set("type", parsed.kind);
          qs = next.toString();
          router.replace(`/ledger?${qs}`);
        }
      }
      await load(qs, { silent: true, pulseDiff: true, skipPulseKeys: pulse });
      closePanel();
    },
    [closePanel, load, pulseNewGraphEntities, queryString, router, searchParams],
  );

  const highlightIds = [
    ...(linkNodeA ? [linkNodeA.id] : []),
    ...(linkNodeB ? [linkNodeB.id] : []),
    ...pulseNodeIds,
  ];

  const panelOpen = panelMode !== "closed";

  return (
    <div
      className={[
        "ledger-constellation-shell flex h-full min-h-0 flex-1 flex-col overflow-hidden",
        reveal ? "ledger-constellation-shell--reveal" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <LedgerCommandChrome
        canWrite={canWrite}
        truncated={Boolean(data?.truncated)}
        onOpenIngest={() => {
          closePanel();
          setIngestOpen(true);
        }}
        nodes={data?.nodes ?? []}
        linkCount={data?.links?.length ?? displayGraph?.links.length ?? 0}
        impactSimulationNodeId={impactSimulationNodeId}
        onStopSimulation={() => {
          setImpactSimulationNodeId(null);
          pushQuery((p) => p.delete("view"));
        }}
        onExportPng={() => exportCortexBriefingPng()}
        linkPickActive={panelMode === "createLink"}
        canNavBack={historyIndex > 0}
        canNavForward={historyIndex >= 0 && historyIndex < navHistory.length - 1}
        onNavBack={navBack}
        onNavForward={navForward}
        hiddenKinds={hiddenKinds}
        onToggleKind={(kind) => {
          pushQuery((p) => {
            const next = new Set(hiddenKinds);
            if (next.has(kind)) next.delete(kind);
            else next.add(kind);
            if (next.size === 0) p.delete("hideTypes");
            else p.set("hideTypes", [...next].join(","));
          });
        }}
        viewMode={viewMode}
        onViewMode={(view) => {
          pushQuery((p) => {
            if (view === "constellation") p.delete("view");
            else p.set("view", view);
          });
        }}
        intersectionMode={intersectionMode}
        onToggleIntersection={() => {
          setIntersectionPick(null);
          pushQuery((p) => {
            if (p.get("intersection") === "1") p.delete("intersection");
            else p.set("intersection", "1");
          });
        }}
        onFlyToSearch={(nodeId) => graphRef.current?.flyToNode(nodeId)}
      />

      <div className="relative min-h-0 flex-1 overflow-hidden" aria-label="Carte constellation">
        <div className="ledger-constellation-map-layer">
          {loading ? (
            <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-[var(--ledger-muted)]">
              Connexion au registre…
            </p>
          ) : null}
          {error ? (
            <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-[var(--ledger-accent)]">
              {error}
            </p>
          ) : null}
          {data && data.nodes.length === 0 && !loading ? (
            <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-[var(--ledger-muted)]">
              {canWrite
                ? "Registre vide. + Nouvelle entrée pour commencer."
                : "Registre vide."}
            </p>
          ) : null}
          {forceGraphData && forceGraphData.nodes.length > 0 ? (
            <>
              <LedgerForceGraph
                ref={graphRef}
                data={forceGraphData}
                focusId={data?.focusId ?? null}
                selectedNodeId={inspectNode?.id ?? null}
                onNodeClick={onGraphNodeClick}
                onBackgroundClick={onGraphBackgroundClick}
                highlightNodeIds={highlightIds}
                linkPickActive={panelMode === "createLink"}
                impactSimulationNodeId={impactSimulationNodeId}
                resonanceCenterId={resonanceCenterId}
                intersectionHighlightIds={intersectionSet}
                viewMode={viewMode}
                focusDepth={focusDepth}
                onViewportChange={(vp) => {
                  setCortexViewport(vp);
                  const tier = resolveCortexZoomTier(vp.k);
                  setMapZoomTier((prev) => (prev === tier ? prev : tier));
                }}
              />
              <LedgerGraphMinimap
                nodes={forceGraphData.nodes}
                positions={nodePositions}
                viewport={cortexViewport}
                focusId={inspectNode?.id ?? data?.focusId}
                zoomTier={mapZoomTier}
              />
            </>
          ) : null}
          <div className="pointer-events-auto absolute bottom-3 right-3 z-20 flex flex-col items-end gap-1.5 text-[10px]">
            <div className="flex items-center gap-1 rounded-lg border border-[var(--ledger-border)] bg-black/55 px-1.5 py-1 backdrop-blur-md">
              <button
                type="button"
                className="ledger-btn min-h-[34px] min-w-[34px] px-2 py-0.5"
                onClick={() => graphRef.current?.zoomBy(1.2)}
                aria-label="Zoom avant"
              >
                +
              </button>
              <button
                type="button"
                className="ledger-btn min-h-[34px] min-w-[34px] px-2 py-0.5"
                onClick={() => graphRef.current?.zoomBy(1 / 1.2)}
                aria-label="Zoom arrière"
              >
                −
              </button>
              <span className="mx-0.5 h-5 w-px bg-[var(--ledger-border)]" aria-hidden />
              <button
                type="button"
                className="ledger-btn min-h-[34px] px-2 py-0.5"
                onClick={() => graphRef.current?.zoomToFit()}
              >
                Recentrer
              </button>
              <button
                type="button"
                className="ledger-btn min-h-[34px] px-2 py-0.5"
                onClick={() => graphRef.current?.reorganize()}
              >
                Réorganiser
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1 rounded-lg border border-[var(--ledger-border)] bg-black/55 px-1.5 py-1 backdrop-blur-md">
              <span className="px-1 text-[var(--ledger-muted)]">Focus</span>
              <button
                type="button"
                className={[
                  "ledger-btn min-h-[34px] px-2 py-0.5",
                  focusDepth === 1 ? "ring-1 ring-[var(--ledger-accent)]" : "",
                ].join(" ")}
                onClick={() => setFocusDepth(1)}
              >
                1°
              </button>
              <button
                type="button"
                className={[
                  "ledger-btn min-h-[34px] px-2 py-0.5",
                  focusDepth === 2 ? "ring-1 ring-[var(--ledger-accent)]" : "",
                ].join(" ")}
                onClick={() => setFocusDepth(2)}
              >
                2°
              </button>
              <span className="mx-0.5 hidden h-5 w-px bg-[var(--ledger-border)] sm:inline" aria-hidden />
              <button
                type="button"
                className="ledger-btn min-h-[34px] px-2 py-0.5"
                onClick={() => setSince("all")}
              >
                Tout
              </button>
              <button
                type="button"
                className="ledger-btn min-h-[34px] px-2 py-0.5"
                onClick={() => setSince("7d")}
              >
                7j
              </button>
              <button
                type="button"
                className="ledger-btn min-h-[34px] px-2 py-0.5"
                onClick={() => setSince("24h")}
              >
                24h
              </button>
            </div>
          </div>
        </div>

        {ingestOpen && canWrite ? (
          <LedgerIngestDrawer
            onClose={() => setIngestOpen(false)}
            onInjected={(r) => {
              setIngestOpen(false);
              void handleIngested(r);
            }}
            onManualNode={onAddNode}
            onManualLink={onAddLink}
            onManualSighting={onAddSighting}
          />
        ) : null}

        {panelOpen ? (
          <LedgerRightPanel
            mode={panelMode}
            inspectNode={inspectNode}
            linkNodeA={linkNodeA}
            linkNodeB={linkNodeB}
            graphNodes={data?.nodes ?? []}
            graphLinks={data?.links ?? []}
            sightingSeedNode={sightingSeedNode}
            onPickLinkNode={onPickLinkNode}
            onClose={closePanel}
            onSaved={onSaved}
            onOpenSighting={onOpenSighting}
            onSimulate={(nodeId) => setImpactSimulationNodeId(nodeId)}
            canWrite={canWrite}
          />
        ) : null}
      </div>
    </div>
  );
}

export function LedgerConstellation({ canWrite }: { canWrite: boolean }) {
  return (
    <Suspense
      fallback={
        <p className="p-4 text-sm text-[var(--ledger-muted)]">Chargement de la constellation…</p>
      }
    >
      <ConstellationInner canWrite={canWrite} />
    </Suspense>
  );
}