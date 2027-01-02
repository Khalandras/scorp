"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MatterListCard } from "@/components/portal/matters/MatterListCard";
import { LiveSearchInput } from "@/components/ui/LiveSearchInput";
import { MobileRevealList } from "@/components/ui/MobileRevealList";
import { haystackIncludes } from "@/lib/portal/search-normalize";
import { readSearchParam, replaceSearchParams } from "@/lib/portal/replace-search-params";
import { MattersKanban } from "@/components/portal/matters/MattersKanban";
import {
  MattersViewToggle,
  readMattersViewMode,
  type MattersViewMode,
} from "@/components/portal/matters/MattersViewToggle";
import {
  AssignmentRole,
  MatterOrigin,
  MatterStatus,
  type MatterType,
} from "@khalandras/db-scorp";

export type SerializedMatterRow = {
  id: string;
  number: string;
  title: string;
  type: MatterType;
  origin: MatterOrigin;
  status: MatterStatus;
  openedAt: string;
  updatedAt: string;
  factsAt?: string | null;
  /** Tri / affichage : faits ou première présence commis */
  referenceAt: string;
  nextDeadlineAt: string | null;
  organizationId?: string | null;
  organizationDisplayName?: string | null;
  clientRecord: { id: string; displayName: string } | null;
  assignments: {
    role: AssignmentRole;
    userId: string;
    user: { profile: { displayName: string } | null; discordUsername: string };
  }[];
  isFavorite?: boolean;
  /** Staff : avocats bordereau (présences commis), pas le LEAD. */
  bordereauLine?: string | null;
};

type TacticalFilter = "all" | "open" | "commis" | "org" | "mine";
type SortQuick = "ref_near" | "recent";

const TACTICAL_LABELS: Record<TacticalFilter, string> = {
  all: "TOUS",
  open: "OUVERTS",
  commis: "COMMIS D'OFFICE",
  org: "ENTREPRISE",
  mine: "MES DOSSIERS",
};

function parseTactical(v: string | null): TacticalFilter {
  if (v === "open" || v === "commis" || v === "org" || v === "mine") return v;
  return "all";
}

function parseSortQuick(v: string | null): SortQuick {
  return v === "ref_near" ? "ref_near" : "recent";
}

function referenceMs(m: SerializedMatterRow): number {
  const raw = m.referenceAt ?? m.factsAt ?? m.openedAt;
  return new Date(raw).getTime();
}

/** Chrono dossier : date de référence, pas la dernière édition métadonnées. */
function compareReferenceChrono(
  a: SerializedMatterRow,
  b: SerializedMatterRow,
  direction: "desc" | "asc",
): number {
  const da = referenceMs(a);
  const db = referenceMs(b);
  if (da !== db) return direction === "desc" ? db - da : da - db;
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}

export function MattersListWorkspace({
  matters,
  staffMode,
  userId,
  showMineFilter,
}: {
  matters: SerializedMatterRow[];
  staffMode: boolean;
  userId: string;
  showMineFilter: boolean;
}) {
  const [q, setQ] = useState(() => readSearchParam("q") ?? "");
  const [tactical, setTactical] = useState<TacticalFilter>(() => parseTactical(readSearchParam("tactical")));
  const [sortQuick, setSortQuick] = useState<SortQuick>(() => parseSortQuick(readSearchParam("sortQuick")));
  const [viewMode, setViewMode] = useState<MattersViewMode>(() => readMattersViewMode());

  const syncUrl = useCallback((nextQ: string, nextTactical: TacticalFilter, nextSort: SortQuick) => {
    replaceSearchParams((params) => {
      const trimmed = nextQ.trim();
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      if (nextTactical === "all") params.delete("tactical");
      else params.set("tactical", nextTactical);
      if (nextSort === "recent") params.delete("sortQuick");
      else params.set("sortQuick", nextSort);
    });
  }, []);

  useEffect(() => {
    syncUrl(q, tactical, sortQuick);
  }, [q, tactical, sortQuick, syncUrl]);

  const tacticalCounts = useMemo(() => {
    const counts: Record<TacticalFilter, number> = {
      all: matters.length,
      open: 0,
      commis: 0,
      org: 0,
      mine: 0,
    };
    for (const m of matters) {
      if (m.status === MatterStatus.OPEN) counts.open += 1;
      if (m.origin === MatterOrigin.COMMIS_OFFICE) counts.commis += 1;
      if (m.organizationId) counts.org += 1;
      if (m.assignments.some((a) => a.userId === userId)) counts.mine += 1;
    }
    return counts;
  }, [matters, userId]);

  const filtered = useMemo(() => {
    let rows = [...matters];
    if (tactical === "open") rows = rows.filter((m) => m.status === MatterStatus.OPEN);
    else if (tactical === "commis") rows = rows.filter((m) => m.origin === MatterOrigin.COMMIS_OFFICE);
    else if (tactical === "org") rows = rows.filter((m) => Boolean(m.organizationId));
    else if (tactical === "mine") rows = rows.filter((m) => m.assignments.some((a) => a.userId === userId));

    if (q.trim()) {
      rows = rows.filter((m) => {
        const lead = m.assignments.find((a) => a.role === AssignmentRole.LEAD);
        const leadName = lead?.user.profile?.displayName ?? lead?.user.discordUsername ?? "";
        const hay = [m.number, m.title, m.clientRecord?.displayName ?? "", leadName].join(" ");
        return haystackIncludes(hay, q);
      });
    }

    if (sortQuick === "ref_near") {
      rows.sort((a, b) => compareReferenceChrono(a, b, "asc"));
    } else {
      rows.sort((a, b) => compareReferenceChrono(a, b, "desc"));
    }
    return rows;
  }, [matters, tactical, q, sortQuick, userId]);

  const tacticalOptions: TacticalFilter[] = showMineFilter
    ? ["all", "open", "commis", "org", "mine"]
    : ["all", "open", "commis", "org"];

  return (
    <div className="mt-6 space-y-4">
      <LiveSearchInput
        value={q}
        onChange={setQ}
        matchCount={filtered.length}
        totalCount={matters.length}
        placeholder="Réf., titre, client, avocat…"
      />
      <p className="text-[10px] text-[var(--scorp-muted)]">
        Filtres sur les {matters.length} dossiers affichés (liste cabinet tronquée si plus ample).
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {tacticalOptions.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTactical(key)}
            className={`rounded border px-2.5 py-1 font-portal-mono text-[10px] uppercase tracking-wide transition-colors ${
              tactical === key
                ? "border-[color-mix(in_srgb,var(--scorp-gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--scorp-gold)_12%,transparent)] text-[var(--scorp-gold)]"
                : "border-[var(--portal-border)] text-[var(--scorp-muted)] hover:border-[color-mix(in_srgb,var(--scorp-gold)_25%,transparent)]"
            }`}
          >
            {TACTICAL_LABELS[key]} ({tacticalCounts[key]})
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-white/10" aria-hidden />
        <button
          type="button"
          onClick={() => setSortQuick("ref_near")}
          className={`rounded border px-2 py-1 text-[10px] ${
            sortQuick === "ref_near"
              ? "border-[var(--scorp-gold)]/40 text-white"
              : "border-transparent text-[var(--scorp-muted)]"
          }`}
        >
          Date réf. proche
        </button>
        <button
          type="button"
          onClick={() => setSortQuick("recent")}
          className={`rounded border px-2 py-1 text-[10px] ${
            sortQuick === "recent"
              ? "border-[var(--scorp-gold)]/40 text-white"
              : "border-transparent text-[var(--scorp-muted)]"
          }`}
        >
          Plus récents (date faits)
        </button>
        {staffMode ? (
          <span className="ml-auto">
            <MattersViewToggle value={viewMode} onChange={setViewMode} />
          </span>
        ) : null}
      </div>
      {filtered.length === 0 ? (
        <p className="text-sm text-[var(--scorp-muted)]">Aucun dossier pour ces critères.</p>
      ) : viewMode === "kanban" && staffMode ? (
        <MattersKanban matters={filtered} staffMode={staffMode} />
      ) : (
        <MobileRevealList
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          resetKey={`${tactical}|${sortQuick}|${q.trim()}`}
          items={filtered.map((m) => ({
            key: m.id,
            node: (
              <MatterListCard
                matter={{
                  ...m,
                  assignments: m.assignments.map(({ userId: _uid, ...rest }) => rest),
                }}
                organizationDisplayName={m.organizationDisplayName}
                staffMode={staffMode}
              />
            ),
          }))}
        />
      )}
    </div>
  );
}