"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { exportCortexBriefingPng } from "@/lib/ledger/export-cortex-briefing-png";
import { useRouter, useSearchParams } from "next/navigation";
import { LedgerForceGraph } from "@/components/ledger/constellation/LedgerForceGraph";
import { LedgerGraphHud } from "@/components/ledger/constellation/LedgerGraphHud";
import {
  LedgerRightPanel,
  type PanelMode,
} from "@/components/ledger/constellation/LedgerRightPanel";
import type { LedgerGraphNode, LedgerGraphPayload } from "@/lib/ledger/ledger-graph";
import {
  LEDGER_UNSEAL_HANDOFF_MS,
  LEDGER_UNSEAL_REVEAL_KEY,
} from "@/lib/ledger-seal-manifest";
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
  const [loading, setLoading] = useState(true);
  const shiftHeldRef = useRef(false);
  const reduce = useReducedMotion();
  const [reveal, setReveal] = useState(false);

  const queryString = searchParams.toString();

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

  const load = useCallback(async (queryOverride?: string, opts?: { silent?: boolean }) => {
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
      setData(json);
    } catch {
      if (!opts?.silent) {
        setError("Réseau indisponible.");
        setData(null);
      }
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, [queryString]);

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
    const tick = window.setInterval(() => {
      if (document.hidden) return;
      void load(undefined, { silent: true });
      void fetch("/api/ledger/presence", { method: "POST", credentials: "include" });
    }, 3500);
    return () => window.clearInterval(tick);
  }, [load]);

  const closePanel = useCallback(() => {
    setPanelMode("closed");
    setInspectNode(null);
    setLinkNodeA(null);
    setLinkNodeB(null);
    setSightingSeedNode(null);
  }, []);

  const onGraphBackgroundClick = useCallback(() => {
    if (panelMode === "inspect") {
      closePanel();
    }
  }, [panelMode, closePanel]);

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
      setInspectNode(node);
      setPanelMode("inspect");
    },
    [canWrite, panelMode, linkNodeA, linkNodeB],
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
      await load(qs);
    },
    [closePanel, load, queryString, router],
  );

  const highlightIds = [
    ...(linkNodeA ? [linkNodeA.id] : []),
    ...(linkNodeB ? [linkNodeB.id] : []),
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
      <LedgerGraphHud
        canWrite={canWrite}
        truncated={Boolean(data?.truncated)}
        onAddNode={onAddNode}
        onAddLink={onAddLink}
        onAddSighting={onAddSighting}
        nodes={data?.nodes ?? []}
        activeOperators={data?.activeOperators ?? 0}
        impactSimulationNodeId={impactSimulationNodeId}
        onStopSimulation={() => setImpactSimulationNodeId(null)}
        onExportPng={() => exportCortexBriefingPng()}
        linkPickActive={panelMode === "createLink"}
      />

      <p className="ledger-constellation-mobile-hint shrink-0 px-2 py-0.5 text-center text-[10px] text-[var(--ledger-muted)]">
        Carte optimisée sur bureau.
      </p>

      <nav className="relative flex min-h-0 flex-1 overflow-hidden" aria-label="Carte constellation">
        <div className="relative min-h-0 min-w-0 flex-1">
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
                ? "Registre vide. Utilise Ajouter pour créer un nœud."
                : "Registre vide."}
            </p>
          ) : null}
          {data && data.nodes.length > 0 ? (
            <LedgerForceGraph
              data={{ nodes: data.nodes, links: data.links }}
              focusId={data.focusId}
              selectedNodeId={inspectNode?.id ?? null}
              onNodeClick={onGraphNodeClick}
              onBackgroundClick={onGraphBackgroundClick}
              highlightNodeIds={highlightIds}
              linkPickActive={panelMode === "createLink"}
              impactSimulationNodeId={impactSimulationNodeId}
            />
          ) : null}
        </div>

        {panelOpen ? (
          <LedgerRightPanel
            mode={panelMode}
            inspectNode={inspectNode}
            linkNodeA={linkNodeA}
            linkNodeB={linkNodeB}
            graphNodes={data?.nodes ?? []}
            sightingSeedNode={sightingSeedNode}
            onPickLinkNode={onPickLinkNode}
            onClose={closePanel}
            onSaved={onSaved}
            onOpenSighting={onOpenSighting}
            onSimulate={(nodeId) => setImpactSimulationNodeId(nodeId)}
            canWrite={canWrite}
          />
        ) : null}
      </nav>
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