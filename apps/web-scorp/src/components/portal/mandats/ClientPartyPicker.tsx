"use client";

import { useEffect, useState } from "react";
import { PortalSearchField, type PortalSearchSuggestRow } from "@/components/portal/PortalSearchField";
import { usePortalSuggest } from "@/hooks/use-portal-suggest";

export type ClientPartyOrg = {
  id: string;
  displayName: string;
  legalName: string;
  ownerUserId?: string | null;
};

export function ClientPartyPicker({
  value,
  onChange,
  allowCreate = true,
  onQuickCreateOrg,
  label = "Structure cliente",
  pickedLabel,
  searchPlaceholder = "Rechercher une structure…",
  scope = "accessible",
  initialPicked,
}: {
  value: string;
  onChange: (orgId: string, org?: ClientPartyOrg) => void;
  allowCreate?: boolean;
  onQuickCreateOrg?: (nameSeed?: string) => void;
  label?: string;
  pickedLabel?: string;
  searchPlaceholder?: string;
  scope?: "accessible" | "registry";
  initialPicked?: ClientPartyOrg | null;
}) {
  const pickedTitle = pickedLabel ?? label;
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<ClientPartyOrg | null>(initialPicked ?? null);

  useEffect(() => {
    if (!value) {
      setPicked(null);
      return;
    }
    if (initialPicked && initialPicked.id === value) {
      setPicked(initialPicked);
    }
  }, [value, initialPicked]);

  const { items, loading } = usePortalSuggest({
    endpoint: "/api/portal/employer-orgs/suggest",
    query: query,
    enabled: !value,
    scope,
  });

  const suggestRows: PortalSearchSuggestRow[] = items.map((o) => ({
    id: o.id,
    primary: o.displayName,
    secondary: o.legalName,
  }));

  const showPicked = value && picked;

  if (showPicked) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-[var(--scorp-muted)]">{pickedTitle}</p>
        <p className="text-sm text-white">
          {picked.displayName}
          <span className="mt-0.5 block text-xs text-[var(--scorp-muted)]">{picked.legalName}</span>
        </p>
        <button
          type="button"
          className="text-xs text-[var(--scorp-muted)] underline"
          onClick={() => {
            onChange("");
            setPicked(null);
            setQuery("");
          }}
        >
          Changer
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <PortalSearchField
        label={label}
        placeholder={searchPlaceholder}
        value={query}
        onChange={setQuery}
        pendingHint={loading ? <span className="text-[10px] text-[var(--scorp-muted)]">…</span> : null}
        suggestions={suggestRows}
        onPickSuggestion={(row) => {
          const org = items.find((o) => o.id === row.id);
          if (!org) return;
          const full: ClientPartyOrg = {
            id: org.id,
            displayName: org.displayName,
            legalName: org.legalName ?? "",
            ownerUserId:
              "ownerUserId" in org ? ((org as { ownerUserId?: string | null }).ownerUserId ?? null) : undefined,
          };
          setPicked(full);
          onChange(org.id, full);
          setQuery("");
        }}
      />
      {allowCreate && onQuickCreateOrg ? (
        <button
          type="button"
          className="text-xs text-[var(--scorp-gold)] underline"
          onClick={() => onQuickCreateOrg(query.trim() || undefined)}
        >
          {!loading && query.trim().length >= 2 && suggestRows.length === 0
            ? `Créer « ${query.trim()} »`
            : "Créer une structure"}
        </button>
      ) : null}
    </div>
  );
}