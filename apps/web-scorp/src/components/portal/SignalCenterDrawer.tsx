"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Item = {
  id: string;
  title: string;
  body: string | null;
  href: string | null;
  createdAt: string;
};

export function SignalCenterDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = useState<Item[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/portal/notifications");
    if (!res.ok) return;
    const data = (await res.json()) as { items: Item[] };
    setItems(data.items ?? []);
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  async function markRead(id: string) {
    await fetch(`/api/portal/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex justify-end bg-black/50" role="dialog" aria-modal>
      <button type="button" className="flex-1" aria-label="Fermer" onClick={onClose} />
      <aside className="portal-card portal-corner-frame h-full w-full max-w-md overflow-y-auto border-l border-[var(--portal-border)] bg-[var(--portal-depth-panel)] p-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--scorp-gold)]">Signal Center</h2>
          <button type="button" onClick={onClose} className="text-xs text-[var(--scorp-muted)]">
            Fermer
          </button>
        </div>
        <ul className="mt-4 space-y-3 text-sm">
          {items.length === 0 ? (
            <li className="text-[var(--scorp-muted)]">Aucun signal en attente.</li>
          ) : (
            items.map((n) => (
              <li key={n.id} className="portal-badge-metal rounded border border-[var(--portal-border)] p-3">
                <p className="font-medium text-white">{n.title}</p>
                {n.body ? <p className="mt-1 text-[var(--scorp-muted)]">{n.body}</p> : null}
                <div className="mt-2 flex gap-3 text-xs">
                  {n.href ? (
                    <Link href={n.href} className="text-[var(--scorp-gold)]" onClick={() => void markRead(n.id)}>
                      Ouvrir
                    </Link>
                  ) : null}
                  <button type="button" className="text-[var(--scorp-muted)]" onClick={() => void markRead(n.id)}>
                    Acquitter
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </aside>
    </div>
  );
}