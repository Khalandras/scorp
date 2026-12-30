"use client";

import { useEffect, useState, type ReactNode } from "react";

export function FilterDrawer({
  label = "Filtres",
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        className="scorp-focus-ring min-h-[44px] rounded border border-[var(--portal-border)] px-3 py-2 text-sm text-[var(--scorp-muted)]"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
      </button>
      {open ? (
        <div className="fixed inset-0 z-[60] flex flex-col">
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            aria-label="Fermer"
            onClick={() => setOpen(false)}
          />
          <div className="scorp-drawer-panel relative mt-auto max-h-[85vh] overflow-y-auto border-t border-[var(--portal-border)] bg-[var(--portal-surface)] p-4">
            {children}
          </div>
        </div>
      ) : null}
    </div>
  );
}