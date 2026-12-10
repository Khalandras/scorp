"use client";

import { useCallback, useEffect, useState } from "react";

type Row = {
  id: string;
  label: string;
  status: string;
  engagementTitle: string;
  engagementId: string;
};

export function TreasuryHub() {
  const [items, setItems] = useState<Row[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/portal/treasury");
    if (!res.ok) return;
    const data = (await res.json()) as { items: Row[] };
    setItems(data.items ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function markPaid(id: string) {
    setBusy(id);
    await fetch(`/api/portal/engagements/installments/${encodeURIComponent(id)}/pay`, {
      method: "POST",
    });
    setBusy(null);
    void load();
  }

  if (items.length === 0) return null;

  return (
    <section className="portal-card portal-corner-frame mb-5 p-4">
      <h2 className="text-sm font-medium text-[var(--scorp-gold)]">Trésorerie · échéances ouvertes</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {items.slice(0, 8).map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--portal-border)] pb-2">
            <span>
              {row.engagementTitle} · {row.label}
            </span>
            <button
              type="button"
              disabled={busy === row.id}
              className="text-xs text-[var(--scorp-gold)]"
              onClick={() => void markPaid(row.id)}
            >
              Marquer payé
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}