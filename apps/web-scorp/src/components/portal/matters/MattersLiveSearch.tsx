"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { PortalSearchField, type PortalSearchSuggestRow } from "@/components/portal/PortalSearchField";
import { usePortalSuggest } from "@/hooks/use-portal-suggest";
import { mergeSearchParams } from "@/lib/portal/merge-search-params";

const URL_DEBOUNCE_MS = 450;

export function MattersLiveSearch({
  initialQ = "",
  staffMode = false,
}: {
  initialQ?: string;
  staffMode?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialQ);
  const [urlPending, setUrlPending] = useState(false);
  const [, startTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setValue(initialQ);
  }, [initialQ]);

  const pushQ = useCallback(
    (q: string) => {
      const next = mergeSearchParams(searchParams, { q: q.trim() || undefined });
      const qs = next.toString();
      setUrlPending(false);
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname);
      });
    },
    [pathname, router, searchParams],
  );

  const schedulePush = useCallback(
    (q: string, immediate = false) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (immediate) {
        pushQ(q);
        return;
      }
      setUrlPending(true);
      debounceRef.current = setTimeout(() => pushQ(q), URL_DEBOUNCE_MS);
    },
    [pushQ],
  );

  const { items: clientItems, loading: suggestLoading } = usePortalSuggest({
    endpoint: "/api/portal/clients/suggest",
    query: value,
    enabled: staffMode,
  });

  const suggestRows: PortalSearchSuggestRow[] = clientItems.map((s) => ({
    id: s.id,
    primary: s.displayName,
  }));

  return (
    <PortalSearchField
      label="Recherche"
      placeholder="Nom, titre, numéro"
      value={value}
      onChange={(next) => {
        setValue(next);
        schedulePush(next);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          schedulePush(value, true);
        }
      }}
      pendingHint={
        urlPending || suggestLoading ? (
          <span className="text-[10px] text-[var(--scorp-muted)]">Recherche…</span>
        ) : null
      }
      suggestions={staffMode ? suggestRows : undefined}
      renderSuggestion={
        staffMode
          ? (row) => (
              <Link
                href={`/portal/clients/${row.id}`}
                className="block px-3 py-1.5 text-xs text-white hover:bg-white/10"
                onMouseDown={(e) => e.preventDefault()}
              >
                Fiche · {row.primary}
              </Link>
            )
          : undefined
      }
    />
  );
}