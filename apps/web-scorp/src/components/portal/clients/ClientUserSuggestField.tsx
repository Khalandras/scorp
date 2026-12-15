"use client";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useEffect, useState } from "react";

type SuggestRow = {
  id: string;
  displayName: string;
  loginUsername: string | null;
  discordUsername: string | null;
};

export function ClientUserSuggestField({
  name,
  initialUserId,
  initialLabel,
}: {
  name: string;
  initialUserId?: string;
  initialLabel?: string;
}) {
  const [query, setQuery] = useState(initialLabel ?? "");
  const debounced = useDebouncedValue(query, 200);
  const [items, setItems] = useState<SuggestRow[]>([]);
  const [selectedId, setSelectedId] = useState(initialUserId ?? "");

  useEffect(() => {
    if (debounced.length < 1) {
      setItems([]);
      return;
    }
    void fetch(`/api/portal/users/suggest?q=${encodeURIComponent(debounced)}&context=client_link`)
      .then((r) => r.json())
      .then((data: { items?: SuggestRow[] }) => setItems(data.items ?? []))
      .catch(() => setItems([]));
  }, [debounced]);

  return (
    <div className="relative min-w-[200px] flex-1">
      <input type="hidden" name={name} value={selectedId} />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setSelectedId("");
        }}
        placeholder="Rechercher un compte portail…"
        className="scorp-field min-h-[44px] w-full text-sm"
        autoComplete="off"
      />
      {items.length > 0 && !selectedId ? (
        <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-auto rounded border border-[var(--portal-border)] bg-[var(--portal-surface)] text-sm shadow-lg">
          {items.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                className="block min-h-[40px] w-full px-3 py-2 text-left hover:bg-white/5"
                onClick={() => {
                  setSelectedId(u.id);
                  setQuery(u.displayName);
                  setItems([]);
                }}
              >
                {u.displayName}
                {u.loginUsername ? (
                  <span className="ml-2 text-xs text-[var(--scorp-muted)]">@{u.loginUsername}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}