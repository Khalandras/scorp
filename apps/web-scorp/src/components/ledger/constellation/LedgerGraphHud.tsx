"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LiveSearchInput } from "@/components/ui/LiveSearchInput";
import {
  ledgerLinkKindLabels,
  ledgerNodeKindLabels,
} from "@/lib/ledger/ledger-graph-labels";
import type { LedgerGraphNode, LedgerLinkKind, LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import { parseNodeId } from "@/lib/ledger/ledger-graph";
import type { CortexViewMode } from "@/lib/ledger/ledger-graph-view";
import { haystackIncludes } from "@/lib/portal/search-normalize";
import { LedgerKindGlyph } from "@/components/ledger/icons/LedgerKindGlyph";

const legendNodes: LedgerNodeKind[] = ["person", "vehicle", "group", "place", "matter"];
const legendLinks: LedgerLinkKind[] = ["owns", "member_of", "matter_link", "co_sighting"];

type CortexScope = "all" | "matter" | "organization";

function deriveScope(params: URLSearchParams): CortexScope {
  if (params.get("organizationId")) return "organization";
  if (params.get("matterId")) return "matter";
  return "all";
}

export function LedgerGraphHud({
  canWrite,
  truncated,
  onAddNode,
  onAddLink,
  onAddSighting,
  onOpenIngest,
  nodes,
  activeOperators,
  impactSimulationNodeId = null,
  onStopSimulation,
  onExportPng,
  linkPickActive = false,
  canNavBack = false,
  canNavForward = false,
  onNavBack,
  onNavForward,
  hiddenKinds = new Set<LedgerNodeKind>(),
  onToggleKind,
  viewMode = "constellation" as CortexViewMode,
  onViewMode,
  intersectionMode = false,
  onToggleIntersection,
  onFlyToSearch,
}: {
  canWrite: boolean;
  truncated: boolean;
  onAddNode: () => void;
  onAddLink: () => void;
  onAddSighting: () => void;
  onOpenIngest?: () => void;
  nodes: LedgerGraphNode[];
  activeOperators: number;
  impactSimulationNodeId?: string | null;
  onStopSimulation?: () => void;
  onExportPng?: () => void;
  linkPickActive?: boolean;
  canNavBack?: boolean;
  canNavForward?: boolean;
  onNavBack?: () => void;
  onNavForward?: () => void;
  hiddenKinds?: Set<LedgerNodeKind>;
  onToggleKind?: (kind: LedgerNodeKind) => void;
  viewMode?: CortexViewMode;
  onViewMode?: (view: CortexViewMode) => void;
  intersectionMode?: boolean;
  onToggleIntersection?: () => void;
  onFlyToSearch?: (nodeId: string) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState("");
  const scope = deriveScope(searchParams);
  const [matterIdField, setMatterIdField] = useState(searchParams.get("matterId") ?? "");
  const [organizationIdField, setOrganizationIdField] = useState(
    searchParams.get("organizationId") ?? "",
  );
  const [addOpen, setAddOpen] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMatterIdField(searchParams.get("matterId") ?? "");
    setOrganizationIdField(searchParams.get("organizationId") ?? "");
  }, [searchParams]);

  useEffect(() => {
    if (!addOpen) return;
    const close = (e: MouseEvent) => {
      if (addRef.current && !addRef.current.contains(e.target as Node)) setAddOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [addOpen]);

  const visibleNodes = useMemo(() => {
    if (!q.trim()) return nodes;
    return nodes.filter((n) => haystackIncludes(n.label, q));
  }, [nodes, q]);

  const focusBestMatch = useCallback(() => {
    const pool = visibleNodes.length > 0 ? visibleNodes : nodes;
    const trimmed = q.trim();
  let pick = pool[0];
    if (trimmed) {
      const exact = pool.find((n) => haystackIncludes(n.label, trimmed) && normalizeExact(n.label, trimmed));
      pick = exact ?? pool[0];
    }
    if (!pick) return;
    const parsed = parseNodeId(pick.id);
    if (!parsed) return;
    const next = new URLSearchParams(searchParams.toString());
    next.set("focus", parsed.id);
    next.set("type", parsed.kind);
    next.delete("q");
    router.push(`/ledger?${next.toString()}`);
    onFlyToSearch?.(pick.id);
  }, [nodes, onFlyToSearch, q, router, searchParams, visibleNodes]);

  const applyScope = useCallback(
    (nextScope: CortexScope) => {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("focus");
      next.delete("type");
      next.delete("q");
      next.delete("matterId");
      next.delete("organizationId");
      if (nextScope === "matter" && matterIdField.trim()) {
        next.set("matterId", matterIdField.trim());
      }
      if (nextScope === "organization" && organizationIdField.trim()) {
        next.set("organizationId", organizationIdField.trim());
      }
      router.push(`/ledger?${next.toString()}`);
    },
    [matterIdField, organizationIdField, router, searchParams],
  );

  return (
    <header className="ledger-constellation-hud z-10 flex shrink-0 flex-col gap-1 border-b border-[var(--ledger-border)] bg-[color-mix(in_srgb,var(--ledger-bg)_88%,transparent)] px-3 py-2 backdrop-blur-sm">
      {impactSimulationNodeId ? (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded border border-red-500/40 bg-red-950/30 px-2 py-1">
          <span className="font-portal-mono text-[10px] uppercase tracking-wider text-red-300">
            Simulation de propagation active
          </span>
          <button
            type="button"
            className="ledger-btn text-[10px]"
            onClick={() => onStopSimulation?.()}
          >
            Arrêter simulation
          </button>
        </div>
      ) : null}
      {canWrite && linkPickActive ? (
        <p className="font-portal-mono text-[10px] uppercase tracking-wider text-[var(--ledger-accent)]">
          Sélectionnez le neurone cible (Shift+clic)
        </p>
      ) : null}
      <div className="flex w-full flex-wrap items-center gap-2">
      <h1 className="font-display text-sm tracking-wide text-[var(--ledger-accent)]">CORTEX NEURAL</h1>

      <span className="rounded border border-[var(--ledger-accent)]/35 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[var(--ledger-accent)]">
        Live sync · {activeOperators} opérateur{activeOperators > 1 ? "s" : ""}
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          className="ledger-btn px-2 py-0.5 text-[10px]"
          disabled={!canNavBack}
          onClick={() => onNavBack?.()}
          aria-label="Historique arrière"
        >
          ←
        </button>
        <button
          type="button"
          className="ledger-btn px-2 py-0.5 text-[10px]"
          disabled={!canNavForward}
          onClick={() => onNavForward?.()}
          aria-label="Historique avant"
        >
          →
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 text-[10px]">
        {(
          [
            ["constellation", "Constellation"],
            ["clusters", "Grappes"],
            ["impact", "Impact"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`ledger-btn px-2 py-0.5 ${viewMode === id ? "text-[var(--ledger-accent)]" : ""}`}
            onClick={() => onViewMode?.(id)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className={`ledger-btn px-2 py-0.5 ${intersectionMode ? "text-[var(--ledger-accent)]" : ""}`}
          onClick={() => onToggleIntersection?.()}
        >
          Intersection
        </button>
      </div>

      <div className="flex min-w-[12rem] flex-1 flex-col gap-1">
        <LiveSearchInput
          value={q}
          onChange={setQ}
          matchCount={visibleNodes.length}
          totalCount={nodes.length}
          placeholder="Filtrer nœuds ou focus"
          label="Carte"
          className="min-w-0"
        />
        <button
          type="button"
          className="ledger-btn self-start text-[10px]"
          onClick={() => focusBestMatch()}
        >
          Focus meilleur match
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="text-[10px] text-[var(--ledger-muted)]">
          Scope
          <select
            className="ledger-btn ml-1 text-xs"
            value={scope}
            onChange={(e) => applyScope(e.target.value as CortexScope)}
          >
            <option value="all">Tout le cortex</option>
            <option value="matter">Affaire actuelle</option>
            <option value="organization">Organisations</option>
          </select>
        </label>
        {scope === "matter" ? (
          <input
            className="w-28 font-mono text-xs"
            placeholder="matterId"
            value={matterIdField}
            onChange={(e) => setMatterIdField(e.target.value)}
            onBlur={() => applyScope("matter")}
          />
        ) : null}
        {scope === "organization" ? (
          <input
            className="w-28 font-mono text-xs"
            placeholder="orgId"
            value={organizationIdField}
            onChange={(e) => setOrganizationIdField(e.target.value)}
            onBlur={() => applyScope("organization")}
          />
        ) : null}
      </div>

      <button type="button" className="ledger-btn text-[10px]" onClick={() => onExportPng?.()}>
        Export PNG
      </button>

      {canWrite ? (
        <>
          <button
            type="button"
            className="ledger-btn border border-[var(--ledger-accent)]/50 bg-[color-mix(in_srgb,var(--ledger-accent)_18%,transparent)] text-xs font-medium text-[var(--ledger-accent)]"
            onClick={() => onOpenIngest?.()}
          >
            + Nouvelle entrée
          </button>
          <div ref={addRef} className="relative">
            <button
              type="button"
              onClick={() => setAddOpen((v) => !v)}
              className="ledger-btn text-xs"
            >
              Ajouter
            </button>
            {addOpen ? (
              <AddMenu
                onNode={() => {
                  setAddOpen(false);
                  onAddNode();
                }}
                onLink={() => {
                  setAddOpen(false);
                  onAddLink();
                }}
                onSighting={() => {
                  setAddOpen(false);
                  onAddSighting();
                }}
                onIngest={() => {
                  setAddOpen(false);
                  onOpenIngest?.();
                }}
              />
            ) : null}
          </div>
        </>
      ) : null}

      {truncated ? (
        <span className="text-xs text-[var(--ledger-muted)]">Réseau tronqué</span>
      ) : null}

      <div className="hidden flex-wrap items-center gap-3 text-[10px] text-[var(--ledger-muted)] lg:flex">
        {legendNodes.map((k) => (
          <button
            key={k}
            type="button"
            className={`flex items-center gap-1 ${hiddenKinds.has(k) ? "opacity-35 line-through" : ""}`}
            onClick={() => onToggleKind?.(k)}
          >
            <LedgerKindGlyph
              kind={k}
              size={12}
              style={{ color: `var(--ledger-node-${k})` }}
            />
            {ledgerNodeKindLabels[k]}
          </button>
        ))}
        <span className="mx-1 opacity-30">|</span>
        {legendLinks.map((k) => (
          <span key={k} className="flex items-center gap-1">
            <span
              className="inline-block h-0.5 w-4"
              style={{ background: `var(--ledger-link-${k})` }}
            />
            {ledgerLinkKindLabels[k]}
          </span>
        ))}
      </div>
      </div>
    </header>
  );
}

function normalizeExact(label: string, needle: string): boolean {
  return label.toLowerCase().includes(needle.toLowerCase());
}

function AddMenu({
  onNode,
  onLink,
  onSighting,
  onIngest,
}: {
  onNode: () => void;
  onLink: () => void;
  onSighting: () => void;
  onIngest: () => void;
}) {
  return (
    <div className="absolute right-0 top-full z-30 mt-1 min-w-[9rem] border border-[var(--ledger-border)] bg-[var(--ledger-surface)] py-1 shadow-lg">
      <button
        type="button"
        onClick={onIngest}
        className="block w-full px-3 py-1.5 text-left text-xs font-medium text-[var(--ledger-accent)] hover:bg-[color-mix(in_srgb,var(--ledger-accent)_12%,transparent)]"
      >
        Saisie libre
      </button>
      <button
        type="button"
        onClick={onNode}
        className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[color-mix(in_srgb,var(--ledger-accent)_12%,transparent)]"
      >
        Nœud
      </button>
      <button
        type="button"
        onClick={onLink}
        className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[color-mix(in_srgb,var(--ledger-accent)_12%,transparent)]"
      >
        Connexion
      </button>
      <button
        type="button"
        onClick={onSighting}
        className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[color-mix(in_srgb,var(--ledger-accent)_12%,transparent)]"
      >
        Observation
      </button>
    </div>
  );
}