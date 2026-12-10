"use client";

import { useState } from "react";

type Hit = {
  reference: string;
  title: string;
  excerpt: string;
  slug: string;
};

export default function DroitPublicPage() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (term.length < 2) return;
    setBusy(true);
    const res = await fetch(`/api/public/legal/search?q=${encodeURIComponent(term)}`);
    setBusy(false);
    if (!res.ok) return;
    const data = (await res.json()) as { hits: Hit[] };
    setHits(data.hits ?? []);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl text-white">Recherche juridique</h1>
      <p className="mt-2 text-sm text-[var(--scorp-muted)]">
        Index public des textes San Andreas (consultation limitée).
      </p>
      <form onSubmit={search} className="mt-6 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="flex-1 rounded border border-[var(--scorp-border)] bg-[var(--scorp-surface)] px-3 py-2 text-sm"
          placeholder="Article, infraction, mot-clé…"
        />
        <button type="submit" className="rounded bg-[var(--scorp-gold)] px-4 py-2 text-sm text-black" disabled={busy}>
          Chercher
        </button>
      </form>
      <ul className="mt-8 space-y-4 text-sm">
        {hits.map((h) => (
          <li key={h.slug + h.reference} className="border-b border-[var(--scorp-border)] pb-4">
            <p className="font-medium text-[var(--scorp-gold)]">
              {h.reference} · {h.title}
            </p>
            <p
              className="mt-1 text-[var(--scorp-muted)]"
              dangerouslySetInnerHTML={{ __html: h.excerpt }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}