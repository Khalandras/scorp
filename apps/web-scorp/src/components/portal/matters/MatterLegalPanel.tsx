"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { facadePortalLegalActs } from "@/content/facade";
import { pinMatterArticle } from "@/app/actions";
import { codeArticleHref, codePortalHref } from "@/lib/legal/legal-corpus-shared";

type PinRow = {
  id: string;
  note: string | null;
  legalArticle: { id: string; slug: string; reference: string; title: string };
};

type Suggestion = { id: string; slug: string; reference: string; title: string; excerpt: string };

type Charge = { label: string; ref?: string };

export function MatterLegalPanel({
  matterId,
  legalCorpusKey,
  pins,
  suggestedRefs,
  charges,
}: {
  matterId: string;
  legalCorpusKey: string;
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
      const res = await fetch(
        `/api/portal/code/search?q=${encodeURIComponent(query)}&limit=8&corpus=${encodeURIComponent(legalCorpusKey)}`,
      );
      if (!res.ok) return;
      const data = (await res.json()) as { hits: Suggestion[] };
      setHits(data.hits ?? []);
    });
  }, [legalCorpusKey]);

  useEffect(() => {
    const t = window.setTimeout(() => search(q), 280);
    return () => window.clearTimeout(t);
  }, [q, search]);

  const atelierHref = `/portal/tools/legal-acts?matterId=${encodeURIComponent(matterId)}`;

  return (
    <div className="space-y-6">
      <p className="text-xs text-[var(--scorp-muted)]">
        <Link href={atelierHref} className="scorp-link">
          {facadePortalLegalActs.openAtelier}
        </Link>
      </p>
      <section className="portal-card portal-card--holo p-6">
        <h2 className="text-lg text-[var(--scorp-gold)]">Articles épinglés</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {pins.length === 0 ? <li className="text-[var(--scorp-muted)]">Aucun article.</li> : null}
          {pins.map((p) => (
            <li key={p.id}>
              <Link
                href={codeArticleHref(p.legalArticle.slug, legalCorpusKey, matterId)}
                className="scorp-link"
              >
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
                href={codePortalHref({
                  corpusKey: legalCorpusKey,
                  pinMatter: matterId,
                  work: "seven-code-penal-crimes-et-peines",
                  q: suggestedRefs[0] ?? "",
                })}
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
                  <Link
                    href={codeArticleHref(h.slug, legalCorpusKey, matterId)}
                    className="scorp-link"
                  >
                    {h.reference} · {h.title}
                  </Link>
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
