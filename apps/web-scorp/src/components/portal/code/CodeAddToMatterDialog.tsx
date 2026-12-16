"use client";

import { useEffect, useState } from "react";
import { facadeCode } from "@/content/facade";

type MatterHit = { id: string; label: string };

export function CodeAddToMatterDialog({
  infractionId,
  corpusKey,
  chargeLabel,
  onClose,
}: {
  infractionId: string;
  corpusKey: string;
  chargeLabel: string;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [matters, setMatters] = useState<MatterHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const q = search.trim();
    if (q.length < 1) {
      setMatters([]);
      return;
    }
    const t = window.setTimeout(() => {
      void fetch(`/api/portal/command-search?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((d) => {
          setMatters((d.matters as MatterHit[] | undefined) ?? []);
        })
        .catch(() => setMatters([]));
    }, 200);
    return () => window.clearTimeout(t);
  }, [search]);

  async function addToMatter(matterId: string) {
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/portal/matters/${matterId}/charges`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ infractionId }),
    });
    setBusy(false);
    if (!res.ok) {
      setMessage(facadeCode.addToMatterFailed);
      return;
    }
    setMessage(facadeCode.addToMatterDone);
    window.setTimeout(onClose, 1200);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div className="portal-card max-h-[80vh] w-full max-w-md overflow-y-auto p-4">
        <h3 className="text-sm font-medium text-white">{facadeCode.addToMatterTitle}</h3>
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">{chargeLabel}</p>
        <input
          className="scorp-field mt-3 w-full text-sm"
          placeholder={facadeCode.addToMatterSearch}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
        <ul className="mt-2 space-y-1">
          {matters.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                disabled={busy}
                className="w-full rounded px-2 py-2 text-left text-sm hover:bg-white/5"
                onClick={() => void addToMatter(m.id)}
              >
                {m.label}
              </button>
            </li>
          ))}
        </ul>
        {message ? <p className="mt-2 text-xs text-[var(--scorp-gold)]">{message}</p> : null}
        <button type="button" className="scorp-btn-secondary mt-4 w-full text-sm" onClick={onClose}>
          {facadeCode.dialogClose}
        </button>
      </div>
    </div>
  );
}