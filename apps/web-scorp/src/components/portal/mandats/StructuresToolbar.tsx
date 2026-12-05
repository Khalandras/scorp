"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { PortalSearchField, type PortalSearchSuggestRow } from "@/components/portal/PortalSearchField";
import { usePortalSuggest } from "@/hooks/use-portal-suggest";
import { filterEmployerOrgs, type OrgFilterRow } from "@/lib/portal/filter-orgs-locally";
import { mergeSearchParams } from "@/lib/portal/merge-search-params";

const LOCAL_ONLY_SUGGEST_ORG_COUNT = 30;
const LOCAL_SUGGEST_CAP = 200;

type OrgRow = OrgFilterRow;

export function StructuresToolbar({
  orgs,
  staff,
  filterText,
  onFilterTextChange,
  filteredCount,
  createOrgAction,
}: {
  orgs: OrgRow[];
  staff: boolean;
  filterText: string;
  onFilterTextChange: (next: string) => void;
  filteredCount: number;
  createOrgAction?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [urlSyncPending, setUrlSyncPending] = useState(false);
  const [, startTransition] = useTransition();
  const urlDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  return (
    <div className="portal-card portal-card--holo space-y-3 p-4">
      {createOrgAction ? (
        <div className="flex flex-wrap items-center justify-between gap-3">{createOrgAction}</div>
      ) : null}
      <form
        className="flex flex-wrap items-end gap-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          syncUrlQ(filterText, true);
        }}
      >
        <PortalSearchField
          label="Rechercher une structure"
          placeholder="Nom commercial ou raison sociale…"
          value={filterText}
          onChange={(next) => {
            onFilterTextChange(next);
            syncUrlQ(next);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              syncUrlQ(filterText, true);
            }
          }}
          onBlur={() => syncUrlQ(filterText, true)}
          pendingHint={pendingHint}
          suggestions={suggestRows}
          onPickSuggestion={pickOrg}
        />
        <p className="self-end pb-1 text-xs text-[var(--scorp-muted)]">
          {filteredCount} structure{filteredCount === 1 ? "" : "s"}
        </p>
      </form>
    </div>
  );
}