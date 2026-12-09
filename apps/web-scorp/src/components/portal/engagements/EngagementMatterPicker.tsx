"use client";

import { useCallback, useEffect, useState } from "react";
import { LiveSearchInput } from "@/components/ui/LiveSearchInput";

type MatterItem = { id: string; number: string; title: string; organizationId: string | null };

type Props = {
  matterId: string | null;
  matterLabel: string | null;
  disabled?: boolean;
  onLink: (matter: MatterItem) => void;
  onUnlink: () => void;
};

export function EngagementMatterPicker({
  matterId,
  matterLabel,
  disabled,
  onLink,
  onUnlink,
}: Props) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MatterItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchItems = useCallback(async (q: string) => {
    if (q.length < 1) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/portal/engagements/matters-suggest?q=${encodeURIComponent(q)}`,
      );
      if (!res.ok) return;
      const data = (await res.json()) as { items: MatterItem[] };
      setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void fetchItems(query), 150);
    return () => clearTimeout(t);
  }, [query, fetchItems]);

  return (
    <div className="space-y-3 rounded border border-[var(--scorp-border)] p-4 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-[var(--scorp-muted)]">
          Affaire rattachée
        </span>
        {matterId ? (
          <button
            type="button"
            className="text-xs text-[var(--scorp-muted)] underline"
            disabled={disabled}
            onClick={onUnlink}
          >
            Délier l&apos;affaire
          </button>
        ) : null}
      </div>
      {matterId ? (
        <p className="text-sm text-white">{matterLabel ?? matterId}</p>
      ) : (
        <>
          <LiveSearchInput
            label="Rechercher une affaire"
            value={query}
            onChange={setQuery}
            matchCount={items.length}
            totalCount={items.length}
            placeholder="MAT- ou titre…"
          />
          {loading ? <p className="text-xs text-[var(--scorp-muted)]">Recherche…</p> : null}
          <ul className="max-h-40 space-y-1 overflow-y-auto text-sm">
            {items.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  disabled={disabled}
                  className="w-full rounded px-2 py-1.5 text-left text-white hover:bg-white/5"
                  onClick={() => {
                    onLink(m);
                    setQuery("");
                    setItems([]);
                  }}
                >
                  {m.number} · {m.title}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}