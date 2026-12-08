import Link from "next/link";
import { codeArticleHref, codePortalHref } from "@/lib/legal/legal-corpus";

type PinRow = {
  id: string;
  note: string | null;
  legalArticle: { slug: string; reference: string; title: string; corpusKey?: string };
};

export function MatterPinsSection({
  matterId,
  pins,
  legalCorpusKey,
  compact = false,
}: {
  matterId: string;
  pins: PinRow[];
  legalCorpusKey: string;
  compact?: boolean;
}) {
  const list = compact ? pins.slice(0, 3) : pins;
  return (
    <section className="portal-card portal-card--holo p-6">
      <h2 className="text-lg text-[var(--scorp-gold)]">Articles épinglés</h2>
      <ul className="mt-4 space-y-2 text-sm">
        {list.length === 0 ? <li className="text-[var(--scorp-muted)]">Aucun article épinglé.</li> : null}
        {list.map((p) => {
          const corpus = p.legalArticle.corpusKey ?? legalCorpusKey;
          return (
            <li key={p.id}>
              <Link href={codeArticleHref(p.legalArticle.slug, corpus, matterId)} className="scorp-link">
                {p.legalArticle.reference} · {p.legalArticle.title}
              </Link>
              {p.note ? <span className="text-[var(--scorp-muted)]"> ({p.note})</span> : null}
            </li>
          );
        })}
      </ul>
      {!compact ? (
        <p className="mt-4 text-sm text-[var(--scorp-muted)]">
          <Link
            href={codePortalHref({
              corpusKey: legalCorpusKey,
              pinMatter: matterId,
              work: "seven-code-penal-crimes-et-peines",
            })}
            className="scorp-link"
          >
            Parcourir la bibliothèque pour épingler un article
          </Link>
        </p>
      ) : compact && pins.length > 3 ? (
        <p className="mt-2 text-xs text-[var(--scorp-muted)]">+ {pins.length - 3} autre(s) dans l’onglet Juridique</p>
      ) : null}
    </section>
  );
}