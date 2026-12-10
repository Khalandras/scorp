"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { LiveSearchInput } from "@/components/ui/LiveSearchInput";
import { type PortalSearchSuggestRow } from "@/components/portal/PortalSearchField";
import { usePortalSuggest } from "@/hooks/use-portal-suggest";
import {
  filterEmployerOrgs,
  type OrgFilterRow,
} from "@/lib/portal/filter-orgs-locally";
import { mergeSearchParams } from "@/lib/portal/merge-search-params";

const LOCAL_ONLY_SUGGEST_ORG_COUNT = 30;
const LOCAL_SUGGEST_CAP = 200;

export type StructuresQuickFilter =
  | "all"
  | "active_partners"
  | "negotiation"
  | "alerts";

type OrgRow = OrgFilterRow & {
  counts?: { cdi: number; conventions: number; affaires: number };
  hasPatronAccount?: boolean;
};

function sumCounts(orgs: OrgRow[]) {
  let cdi = 0;
  let mandatsAffaires = 0;
  for (const o of orgs) {
    if (!o.counts) continue;
    cdi += o.counts.cdi;
    mandatsAffaires += o.counts.conventions + o.counts.affaires;
  }
  return { structures: orgs.length, cdi, mandatsAffaires };
}

export function StructuresToolbar({
  orgs,
  staff,
  filterText,
  onFilterTextChange,
  filteredCount,
  quickFilter,
  onQuickFilterChange,
  createOrgAction,
  structuresView = "grid",
  onStructuresViewChange,
}: {
  orgs: OrgRow[];
  staff: boolean;
  filterText: string;
  onFilterTextChange: (next: string) => void;
  filteredCount: number;
  quickFilter: StructuresQuickFilter;
  onQuickFilterChange: (next: StructuresQuickFilter) => void;
  createOrgAction?: ReactNode;
  structuresView?: "grid" | "pipeline";
  onStructuresViewChange?: (view: "grid" | "pipeline") => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [urlSyncPending, setUrlSyncPending] = useState(false);
  const [, startTransition] = useTransition();
  const urlDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const kpi = useMemo(() => sumCounts(orgs), [orgs]);

  const useLocalSuggest = staff && orgs.length > LOCAL_ONLY_SUGGEST_ORG_COUNT && orgs.length <= LOCAL_SUGGEST_CAP;
  const useRemoteSuggest = staff && orgs.length > LOCAL_SUGGEST_CAP;

  const { items: remoteItems, loading: remoteLoading } = usePortalSuggest({
    endpoint: "/api/portal/employer-orgs/suggest",
    query: filterText,
    enabled: useRemoteSuggest,
    scope: "accessible",
  });

  const localSuggestRows: PortalSearchSuggestRow[] = useMemo(() => {
    if (!useLocalSuggest) return [];
    const q = filterText.trim();
    if (q.length < 2) return [];
    return filterEmployerOrgs(orgs, q)
      .slice(0, 8)
      .map((o) => ({ id: o.id, primary: o.displayName, secondary: o.legalName }));
  }, [filterText, orgs, useLocalSuggest]);

  const suggestRows: PortalSearchSuggestRow[] = useMemo(() => {
    if (useRemoteSuggest) {
      return remoteItems.map((o) => ({
        id: o.id,
        primary: o.displayName,
        secondary: o.legalName,
      }));
    }
    return localSuggestRows;
  }, [useRemoteSuggest, remoteItems, localSuggestRows]);

  const syncUrlQ = useCallback(
    (q: string, immediate = false) => {
      if (urlDebounceRef.current) clearTimeout(urlDebounceRef.current);
      const push = () => {
        const next = mergeSearchParams(searchParams, { q: q.trim() || undefined });
        const qs = next.toString();
        setUrlSyncPending(false);
        startTransition(() => {
          router.replace(qs ? `${pathname}?${qs}` : pathname);
        });
      };
      if (immediate) {
        push();
        return;
      }
      setUrlSyncPending(true);
      urlDebounceRef.current = setTimeout(push, 800);
    },
    [pathname, router, searchParams],
  );

  const pickOrg = useCallback(
    (row: PortalSearchSuggestRow) => {
      router.push(`/portal/tools/contracts/org/${encodeURIComponent(row.id)}`);
    },
    [router],
  );

  const pendingHint =
    urlSyncPending || remoteLoading ? (
      <span className="text-[10px] text-[var(--scorp-muted)]">
        {urlSyncPending ? "Sync URL…" : "Suggestions…"}
      </span>
    ) : null;

  const chipClass = (active: boolean) =>
    active
      ? "rounded border border-[var(--scorp-gold)] px-2 py-0.5 text-[var(--scorp-gold)]"
      : "rounded border border-transparent px-2 py-0.5 text-[var(--scorp-muted)] hover:text-white";

  return (
    <div className="portal-card portal-card--holo space-y-3 p-4 lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:gap-4 lg:space-y-0">
      <div className="space-y-3 min-w-0">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[12rem] flex-1">
            <LiveSearchInput
              label="Rechercher une structure"
              placeholder="Organisation, dirigeant, raison sociale…"
              value={filterText}
              onChange={(v) => {
                onFilterTextChange(v);
                syncUrlQ(v);
              }}
              matchCount={filteredCount}
              totalCount={orgs.length}
            />
          </div>
          {createOrgAction}
        </div>
        {pendingHint}
        {suggestRows.length > 0 ? (
          <ul className="space-y-1 text-xs">
            {suggestRows.slice(0, 6).map((row) => (
              <li key={row.id}>
                <button type="button" className="scorp-link" onClick={() => pickOrg(row)}>
                  {row.primary}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="font-portal-mono flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider">
          <button type="button" className={chipClass(quickFilter === "all")} onClick={() => onQuickFilterChange("all")}>
            Toutes
          </button>
          <button
            type="button"
            className={chipClass(quickFilter === "active_partners")}
            onClick={() => onQuickFilterChange("active_partners")}
          >
            Partenaires actifs
          </button>
          <button
            type="button"
            className={chipClass(quickFilter === "negotiation")}
            onClick={() => onQuickFilterChange("negotiation")}
          >
            En négociation
          </button>
          <button
            type="button"
            className={chipClass(quickFilter === "alerts")}
            onClick={() => onQuickFilterChange("alerts")}
          >
            Alertes / à relancer
          </button>
          {onStructuresViewChange ? (
            <span className="ml-auto flex gap-1 normal-case">
              <button
                type="button"
                className={chipClass(structuresView === "grid")}
                onClick={() => onStructuresViewChange("grid")}
              >
                Grille
              </button>
              <button
                type="button"
                className={chipClass(structuresView === "pipeline")}
                onClick={() => onStructuresViewChange("pipeline")}
              >
                Pipeline
              </button>
            </span>
          ) : null}
        </div>
      </div>
      <StructuresKpiPanel kpi={kpi} />
    </div>
  );
}

function StructuresKpiPanel({
  kpi,
}: {
  kpi: { structures: number; cdi: number; mandatsAffaires: number };
}) {
  const items = [
    { label: "Structures", value: kpi.structures },
    { label: "CDI actifs", value: kpi.cdi },
    { label: "Mandats & affaires", value: kpi.mandatsAffaires },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 self-center border-t border-[var(--portal-border)] pt-3 lg:border-t-0 lg:pt-0">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded border border-white/10 bg-black/20 px-2 py-2 text-center"
        >
          <p className="font-portal-mono text-[9px] uppercase tracking-wider text-[var(--scorp-muted)]">
            {item.label}
          </p>
          <p className="font-portal-mono mt-1 text-lg tabular-nums text-[var(--scorp-gold)]">{item.value}</p>
        </div>
      ))}
    </div>
  );
}