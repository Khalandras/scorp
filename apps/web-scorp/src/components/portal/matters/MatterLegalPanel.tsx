"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { pinMatterArticle } from "@/app/actions";

type PinRow = {
  id: string;
  note: string | null;
  legalArticle: { id: string; slug: string; reference: string; title: string };
};

type Suggestion = { id: string; reference: string; title: string; excerpt: string };

type Charge = { label: string; ref?: string };

export function MatterLegalPanel({
  matterId,
  pins,
  suggestedRefs,
  charges,
}: {
  matterId: string;
  pins: PinRow[];
  suggestedRefs: string[];
  charges: Charge[];
}) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Suggestion[]>([]);
  const [, startTransition] = useTransition();

  const search = useCallback((query: string) => {
    if (query.trim().length < 2) {
      setHits([]);
      return;
    }
    startTransition(async () => {
      const res = await fetch(`/api/portal/code/search?q=${encodeURIComponent(query)}&limit=8`);
      if (!res.ok) return;
      const data = (await res.json()) as { hits: Suggestion[] };
      setHits(data.hits ?? []);
    });
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => search(q), 280);
    return () => window.clearTimeout(t);
  }, [q, search]);

  return (
    <div className="space-y-6">
      <section className="portal-card portal-card--holo p-6">
        <h2 className="text-lg text-[var(--scorp-gold)]">Articles épinglés</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {pins.length === 0 ? <li className="text-[var(--scorp-muted)]">Aucun article.</li> : null}
          {pins.map((p) => (
            <li key={p.id}>
              <Link href={`/portal/code/article/${p.legalArticle.slug}`} className="scorp-link">
                {p.legalArticle.reference} · {p.legalArticle.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {charges.length > 0 || suggestedRefs.length > 0 ? (
        <section className="portal-card portal-card--holo p-6 text-sm">
          <h2 className="text-lg text-[var(--scorp-gold)]">Lié aux charges / PV</h2>
          {charges.length > 0 ? (
            <ul className="mt-3 space-y-1 text-[var(--scorp-muted)]">
              {charges.map((c, i) => (
                <li key={i}>
                  {c.label}
                  {c.ref ? ` (art. ${c.ref})` : ""}
                </li>
              ))}
            </ul>
          ) : null}
          {suggestedRefs.length > 0 ? (
            <p className="mt-3 text-xs text-[var(--scorp-muted)]">
              Articles suggérés : {suggestedRefs.join(", ")}.{" "}
              <Link
                href={`/portal/code?pinMatter=${matterId}&work=seven-code-penal-crimes-et-peines&q=${encodeURIComponent(suggestedRefs[0] ?? "")}`}
                className="scorp-link"
              >
                Parcourir
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="portal-card portal-card--holo p-6">
        <h2 className="text-lg text-[var(--scorp-gold)]">Rechercher un article</h2>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Mot-clé ou numéro d'article"
          className="mt-3 w-full text-sm"
          autoComplete="off"
        />
        {hits.length > 0 ? (
          <ul className="mt-3 space-y-2 text-sm">
            {hits.map((h) => (
              <li key={h.id} className="rounded border border-[var(--scorp-border)] p-3">
                <p className="text-white">
                  {h.reference} · {h.title}
                </p>
                <p className="mt-1 text-xs text-[var(--scorp-muted)] line-clamp-2">{h.excerpt}</p>
                <form action={pinMatterArticle.bind(null, matterId)} className="mt-2">
                  <input type="hidden" name="legalArticleId" value={h.id} />
                  <button type="submit" className="text-xs scorp-link">
                    Épingler au dossier
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
