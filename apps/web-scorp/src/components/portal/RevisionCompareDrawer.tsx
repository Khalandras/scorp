"use client";

import { useState } from "react";

export function RevisionCompareDrawer({ engagementId }: { engagementId: string }) {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<{ path: string; before: string; after: string }[]>([]);
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("2");

  async function compare() {
    const res = await fetch(
      `/api/portal/engagements/${encodeURIComponent(engagementId)}/compare?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    );
    if (!res.ok) return;
    const data = (await res.json()) as { lines: typeof lines };
    setLines(data.lines ?? []);
    setOpen(true);
  }

  return (
    <div className="text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="w-12 rounded border px-1"
          aria-label="Révision from"
        />
        <span>→</span>
        <input
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="w-12 rounded border px-1"
          aria-label="Révision to"
        />
        <button type="button" className="text-[var(--scorp-gold)]" onClick={() => void compare()}>
          Comparer révisions
        </button>
      </div>
      {open ? (
        <div className="portal-card mt-2 max-h-64 overflow-y-auto p-3">
          {lines.length === 0 ? (
            <p className="text-[var(--scorp-muted)]">Aucune différence.</p>
          ) : (
            <ul className="space-y-2">
              {lines.map((l) => (
                <li key={l.path}>
                  <span className="text-[var(--scorp-gold)]">{l.path}</span>
                  <div className="text-[var(--scorp-muted)] line-through">{l.before}</div>
                  <div className="text-white">{l.after}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}