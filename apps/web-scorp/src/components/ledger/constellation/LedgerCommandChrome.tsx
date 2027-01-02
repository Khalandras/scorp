"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LedgerLockCoffreButton } from "@/components/ledger/LedgerLockCoffreButton";
import { LedgerKindGlyph } from "@/components/ledger/icons/LedgerKindGlyph";
import {
  ledgerLinkKindLabels,
  ledgerNodeKindLabels,
} from "@/lib/ledger/ledger-graph-labels";
import type { LedgerGraphNode, LedgerLinkKind, LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import { parseNodeId } from "@/lib/ledger/ledger-graph";
import type { CortexViewMode } from "@/lib/ledger/ledger-graph-view";
import { haystackIncludes } from "@/lib/portal/search-normalize";

const filterKinds: { kind: LedgerNodeKind; label: string }[] = [
  { kind: "person", label: "Personne" },
  { kind: "vehicle", label: "Véhicule" },
  { kind: "group", label: "Groupe" },
  { kind: "place", label: "Lieu" },
  { kind: "matter", label: "Dossier" },
];

const legendLinks: LedgerLinkKind[] = ["owns", "member_of", "matter_link", "co_sighting"];

type CortexScope = "all" | "matter" | "organization";
type SegmentedMode = CortexViewMode | "intersection";

function deriveScope(params: URLSearchParams): CortexScope {
  if (params.get("organizationId")) return "organization";
  if (params.get("matterId")) return "matter";
  return "all";
}

function segmentedActive(
  viewMode: CortexViewMode,
  intersectionMode: boolean,
): SegmentedMode {
  if (intersectionMode) return "intersection";
  return viewMode;
}

export function LedgerCommandChrome({
  canWrite,
  truncated,
  onOpenIngest,
  nodes,
  linkCount,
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
  viewMode = "constellation",
  onViewMode,
  intersectionMode = false,
  onToggleIntersection,
  onFlyToSearch,
}: {
  canWrite: boolean;
  truncated: boolean;
  onOpenIngest?: () => void;
  nodes: LedgerGraphNode[];
  linkCount: number;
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
  const [scopeOpen, setScopeOpen] = useState(false);

  useEffect(() => {
    setMatterIdField(searchParams.get("matterId") ?? "");
    setOrganizationIdField(searchParams.get("organizationId") ?? "");
  }, [searchParams]);

  const visibleNodes = useMemo(() => {
    if (!q.trim()) return nodes;
    return nodes.filter((n) => haystackIncludes(n.label, q));
  }, [nodes, q]);

  const focusBestMatch = useCallback(() => {
    const pool = visibleNodes.length > 0 ? visibleNodes : nodes;
    const trimmed = q.trim();
    let pick = pool[0];
    if (trimmed) {
      const exact = pool.find(
        (n) => haystackIncludes(n.label, trimmed) && normalizeExact(n.label, trimmed),
      );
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

  const activeSeg = segmentedActive(viewMode, intersectionMode);

  const onSegment = (mode: SegmentedMode) => {
    if (mode === "intersection") {
      onToggleIntersection?.();
      return;
    }
    if (intersectionMode) onToggleIntersection?.();
    onViewMode?.(mode);
  };

  return (
    <header className="ledger-command-chrome z-10 flex shrink-0 flex-col border-b border-[var(--ledger-border)] bg-[color-mix(in_srgb,var(--ledger-bg)_90%,transparent)] backdrop-blur-sm">
      {impactSimulationNodeId ? (
        <div className="flex items-center justify-between gap-2 border-b border-red-500/30 bg-red-950/25 px-3 py-1">
          <span className="font-portal-mono text-[10px] uppercase tracking-wider text-red-300">
            Simulation active
          </span>
          <button type="button" className="ledger-btn text-[10px]" onClick={() => onStopSimulation?.()}>
            Arrêter
          </button>
        </div>
      ) : null}
      {canWrite && linkPickActive ? (
        <p className="border-b border-[var(--ledger-border)] px-3 py-0.5 font-portal-mono text-[10px] uppercase tracking-wider text-[var(--ledger-accent)]">
          Neurone cible · Shift+clic
        </p>
      ) : null}

      <div className="ledger-command-row flex h-11 min-w-0 items-center justify-between gap-3 px-3 max-sm:h-auto max-sm:flex-wrap max-sm:gap-y-1 max-sm:py-2">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate font-display text-xs tracking-wide text-[var(--ledger-text)] sm:text-sm">
            <span className="text-[var(--ledger-muted)]">GRAND LIVRE //</span>{" "}
            <span className="text-[var(--ledger-accent)]">CORTEX NEURAL</span>
          </h1>
          <span className="hidden shrink-0 rounded border border-[var(--ledger-border)] px-2 py-0.5 font-mono text-[10px] text-[var(--ledger-muted)] sm:inline">
            {nodes.length} nœuds · {linkCount} liens
          </span>
          {truncated ? (
            <span className="text-[10px] text-[var(--ledger-muted)]">tronqué</span>
          ) : null}
        </div>
        <nav className="flex shrink-0 items-center gap-3 text-xs text-[var(--ledger-muted)]">
          <Link href="/ledger" className="hover:text-[var(--ledger-accent)]">
            Accueil
          </Link>
          <Link href="/ledger/unlock" className="hover:text-[var(--ledger-accent)]">
            Coffre
          </Link>
          <Link href="/portal" className="hover:text-[var(--ledger-accent)]">
            Portail
          </Link>
          <LedgerLockCoffreButton />
        </nav>
      </div>

      <div className="ledger-command-row flex h-11 min-w-0 items-center gap-2 px-3 max-sm:h-auto max-sm:flex-wrap max-sm:pb-2">
        <div className="flex shrink-0 items-center gap-1">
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

        <div className="relative min-w-[10rem] flex-1 max-sm:order-last max-sm:basis-full">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                focusBestMatch();
              }
              if (e.key === "Escape") setQ("");
            }}
            placeholder="Rechercher ou focaliser… (Entrée)"
            className="font-portal-mono w-full rounded border border-[var(--ledger-border)] bg-black/35 py-1.5 pl-2 pr-14 text-xs text-ellipsis text-[var(--ledger-text)] placeholder:text-ellipsis placeholder:text-[var(--ledger-muted)]"
            aria-label="Rechercher ou focaliser"
          />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[var(--ledger-muted)]">
            {visibleNodes.length}/{nodes.length}
          </span>
        </div>

        <div className="hidden max-w-[14rem] shrink-0 items-center gap-0.5 overflow-x-auto rounded border border-[var(--ledger-border)] p-0.5 no-scrollbar snap-x snap-mandatory md:flex lg:hidden">
          {(
            [
              ["constellation", "Constellation"],
              ["clusters", "Grappe"],
              ["impact", "Impact"],
              ["intersection", "Intersection"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`ledger-btn shrink-0 snap-start px-2 py-0.5 text-[10px] ${
                activeSeg === id ? "bg-[color-mix(in_srgb,var(--ledger-accent)_18%,transparent)] text-[var(--ledger-accent)]" : ""
              }`}
              onClick={() => onSegment(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-0.5 rounded border border-[var(--ledger-border)] p-0.5 lg:flex">
          {(
            [
              ["constellation", "Constellation"],
              ["clusters", "Grappe"],
              ["impact", "Impact"],
              ["intersection", "Intersection"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`ledger-btn px-2 py-0.5 text-[10px] ${
                activeSeg === id ? "bg-[color-mix(in_srgb,var(--ledger-accent)_18%,transparent)] text-[var(--ledger-accent)]" : ""
              }`}
              onClick={() => onSegment(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative hidden shrink-0 sm:block">
          <button
            type="button"
            className="ledger-btn text-[10px]"
            onClick={() => setScopeOpen((v) => !v)}
          >
            Périmètre ▾
          </button>
          {scopeOpen ? (
            <div className="absolute right-0 top-full z-40 mt-1 min-w-[12rem] border border-[var(--ledger-border)] bg-[var(--ledger-surface)] p-2 shadow-lg">
              <select
                className="ledger-btn mb-2 w-full text-xs"
                value={scope}
                onChange={(e) => applyScope(e.target.value as CortexScope)}
              >
                <option value="all">Tout le cortex</option>
                <option value="matter">Affaire actuelle</option>
                <option value="organization">Organisations</option>
              </select>
              {scope === "matter" ? (
                <input
                  className="mb-1 w-full font-mono text-xs"
                  placeholder="matterId"
                  value={matterIdField}
                  onChange={(e) => setMatterIdField(e.target.value)}
                  onBlur={() => applyScope("matter")}
                />
              ) : null}
              {scope === "organization" ? (
                <input
                  className="w-full font-mono text-xs"
                  placeholder="orgId"
                  value={organizationIdField}
                  onChange={(e) => setOrganizationIdField(e.target.value)}
                  onBlur={() => applyScope("organization")}
                />
              ) : null}
            </div>
          ) : null}
        </div>

        <button type="button" className="ledger-btn shrink-0 text-[10px] max-sm:ml-auto" onClick={() => onExportPng?.()}>
          Export
        </button>

        {canWrite ? (
          <button
            type="button"
            className="ledger-btn shrink-0 border border-[var(--ledger-accent)]/55 bg-[color-mix(in_srgb,var(--ledger-accent)_22%,transparent)] px-3 py-1 text-xs font-medium text-[var(--ledger-accent)]"
            onClick={() => onOpenIngest?.()}
          >
            + Nouvelle entrée
          </button>
        ) : null}
      </div>

      <div className="ledger-command-row flex h-9 min-w-0 items-center justify-between max-sm:h-auto max-sm:py-1 gap-2 border-t border-[var(--ledger-border)]/60 px-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[10px] text-[var(--ledger-muted)]">
          <span className="shrink-0">Filtres rapides :</span>
          {filterKinds.map(({ kind, label }) => (
            <button
              key={kind}
              type="button"
              className={`flex items-center gap-1 rounded border border-transparent px-1.5 py-0.5 hover:border-[var(--ledger-border)] ${
                hiddenKinds.has(kind) ? "opacity-35 line-through" : ""
              }`}
              onClick={() => onToggleKind?.(kind)}
            >
              <LedgerKindGlyph kind={kind} size={12} style={{ color: `var(--ledger-node-${kind})` }} />
              {label}
            </button>
          ))}
        </div>
        <div className="hidden shrink-0 flex-wrap items-center gap-3 text-[10px] text-[var(--ledger-muted)] md:flex">
          {legendLinks.map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className="inline-block h-0.5 w-4" style={{ background: `var(--ledger-link-${k})` }} />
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