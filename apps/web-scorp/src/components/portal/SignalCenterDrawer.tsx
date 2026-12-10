"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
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
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const load = useCallback(async () => {
    const res = await fetch("/api/portal/notifications");
    if (!res.ok) return;
    const data = (await res.json()) as { items: Item[] };
    setItems(data.items ?? []);
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  async function markRead(id: string) {
    setPendingIds((prev) => new Set(prev).add(id));
    await fetch(`/api/portal/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
    setItems((prev) => prev.filter((i) => i.id !== id));
    setPendingIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex justify-end bg-black/50 normal-case" role="dialog" aria-modal>
      <button type="button" className="flex-1" aria-label="Fermer" onClick={onClose} />
      <aside className="portal-card portal-corner-frame relative z-[1] h-full w-full max-w-md overflow-y-auto border-l border-[var(--portal-border)] bg-[var(--portal-depth-panel)] p-4 shadow-2xl normal-case">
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
            items.map((n) => {
              const pending = pendingIds.has(n.id);
              return (
                <li key={n.id} className="portal-badge-metal rounded border border-[var(--portal-border)] p-3">
                  <p className="font-medium text-white">{n.title}</p>
                  {n.body ? <p className="mt-1 text-[var(--scorp-muted)]">{n.body}</p> : null}
                  <div className="mt-2 flex gap-3 text-xs">
                    {n.href ? (
                      <Link
                        href={n.href}
                        className="text-[var(--scorp-gold)]"
                        onClick={() => void markRead(n.id)}
                      >
                        Ouvrir
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      className="text-[var(--scorp-muted)] disabled:opacity-50"
                      disabled={pending}
                      onClick={() => void markRead(n.id)}
                    >
                      {pending ? "…" : "Acquitter"}
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </aside>
    </div>,
    document.body,
  );
}