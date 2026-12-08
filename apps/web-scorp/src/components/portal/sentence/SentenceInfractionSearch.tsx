"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PortalSearchField, type PortalSearchSuggestRow } from "@/components/portal/PortalSearchField";

export type InfractionHit = {
  id: string;
  article: string;
  label: string;
  category: string;
};

export function SentenceInfractionSearch({
  onPick,
  corpusQuery = "",
}: {
  onPick: (id: string) => void;
  corpusQuery?: string;
}) {
  const [q, setQ] = useState("");
  const [pending, setPending] = useState(false);
  const [suggestions, setSuggestions] = useState<PortalSearchSuggestRow[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchHits = useCallback(async (query: string) => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    setPending(true);
    try {
      const p = new URLSearchParams({ q: query, limit: "12" });
      const res = await fetch(
        `/api/portal/sentence/infractions?${corpusQuery ? `${corpusQuery}&` : ""}${p}`,
      );
      if (!res.ok) {
        setSuggestions([]);
        return;
      }
      const data = (await res.json()) as { hits: InfractionHit[] };
      setSuggestions(
        (data.hits ?? []).map((h) => ({
          id: h.id,
          primary: `${h.article} · ${h.label}`,
          secondary: h.category,
        })),
      );
    } finally {
      setPending(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchHits(q), 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q, fetchHits]);

  return (
    <PortalSearchField
      label="Ajouter un chef"
      placeholder="Article, libellé ou id…"
      value={q}
      onChange={setQ}
      pendingHint={pending ? <span className="text-xs text-[var(--scorp-muted)]">Recherche…</span> : undefined}
      suggestions={suggestions}
      onPickSuggestion={(row) => {
        onPick(row.id);
        setQ("");
        setSuggestions([]);
      }}
    />
  );
}