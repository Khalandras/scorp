"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { facadeCode } from "@/content/facade";
import {
  buildOfficialCitation,
  estimateVisibleParagraphs,
  formatArticleBodyHtml,
  splitArticleParagraphs,
} from "@/lib/legal/legal-body-format";
import type { SevenInfraction } from "@/lib/legal/seven-sentence/types";
import { infractionBannerSummary } from "@/lib/legal/legal-article-infraction-banner";
import { CodeAddToMatterDialog } from "@/components/portal/code/CodeAddToMatterDialog";

export type CodeResultHit = {
  id: string;
  slug: string;
  reference: string;
  title: string;
  workKey: string;
  chapterPath: string | null;
  body: string;
  infraction?: SevenInfraction | null;
};

type Neighbors = { prev?: { slug: string; reference: string }; next?: { slug: string; reference: string } };

export function CodeSearchResultCard({
  hit,
  highlightTerms,
  corpusKey,
  pinMatter,
  articleHref,
  libraryQs,
  neighbors,
  pinned,
  onTogglePin,
  forceExpanded,
}: {
  hit: CodeResultHit;
  highlightTerms: string[];
  corpusKey: string;
  pinMatter?: string;
  articleHref: string;
  libraryQs: string;
  neighbors?: Neighbors;
  pinned?: boolean;
  onTogglePin?: () => void;
  forceExpanded?: boolean;
}) {
  const paragraphs = splitArticleParagraphs(hit.body);
  const visibleCount = estimateVisibleParagraphs(paragraphs, 35);
  const [expanded, setExpanded] = useState(forceExpanded ?? false);
  const [toast, setToast] = useState<string | null>(null);
  const [matterOpen, setMatterOpen] = useState(false);
  const isExpanded = forceExpanded ?? expanded;
  const hiddenParas = Math.max(0, paragraphs.length - visibleCount);

  const bodyParagraphs = isExpanded ? paragraphs : paragraphs.slice(0, visibleCount);
  const bodyHtml = formatArticleBodyHtml(bodyParagraphs.join("\n\n"), highlightTerms);

  const inf = hit.infraction ?? null;
  const banner = inf ? infractionBannerSummary(inf) : null;

  const copyCitation = useCallback(async () => {
    const text = buildOfficialCitation(hit.reference, hit.title, hit.body);
    try {
      await navigator.clipboard.writeText(text);
      setToast(facadeCode.citationCopied);
      window.setTimeout(() => setToast(null), 2500);
    } catch {
      setToast(facadeCode.citationCopyFailed);
    }
  }, [hit]);

  const sentenceHref = inf
    ? `/portal/tools/sentence?corpus=${encodeURIComponent(corpusKey)}&infractionId=${encodeURIComponent(inf.id)}`
    : null;

  return (
    <article id={hit.slug} className="portal-card scorp-card-lift scroll-mt-24 p-4 text-sm">
      <header>
        <Link href={articleHref} className="scorp-link font-medium text-[var(--scorp-gold)]">
          {hit.reference}
        </Link>
        <span className="text-[var(--scorp-muted)]"> · </span>
        <span className="text-white">{hit.title}</span>
      </header>

      {banner ? (
        <div className="mt-3 rounded border border-[var(--scorp-gold)]/40 bg-[color-mix(in_srgb,var(--scorp-gold)_12%,transparent)] px-3 py-2 text-xs text-[var(--scorp-text)]">
          <span className="font-medium text-[var(--scorp-gold)]">{facadeCode.infractionBannerLabel}</span>
          <span className="ml-2">{banner.category}</span>
          <span className="ml-2">· {facadeCode.infractionFineLabel} {banner.fineNominal.toLocaleString("fr-FR")} USD</span>
          <span className="ml-2">
            · {facadeCode.infractionCustodyLabel} {Math.round(banner.custodyNominalMinutes / 60)} h (palier nominal)
          </span>
        </div>
      ) : null}

      <div
        className="code-article-body mt-3 text-xs leading-relaxed text-[var(--scorp-muted)] [&_mark]:rounded-sm [&_mark]:bg-[color-mix(in_srgb,var(--scorp-gold)_35%,transparent)] [&_mark]:px-0.5 [&_mark]:text-[var(--scorp-text)]"
        dangerouslySetInnerHTML={{ __html: bodyHtml }}
      />

      {!forceExpanded && hiddenParas > 0 && !isExpanded ? (
        <button
          type="button"
          className="scorp-btn-secondary mt-3 min-h-[38px] text-xs"
          onClick={() => setExpanded(true)}
        >
          {facadeCode.expandArticleLabel.replace("{n}", String(hiddenParas))}
        </button>
      ) : null}

      {(neighbors?.prev || neighbors?.next) && (
        <nav className="mt-3 flex flex-wrap gap-3 border-t border-[var(--scorp-border)] pt-3 text-xs">
          {neighbors.prev ? (
            <Link href={`/portal/code/article/${neighbors.prev.slug}?${libraryQs}`} className="scorp-link">
              {facadeCode.neighborPrev} {neighbors.prev.reference}
            </Link>
          ) : null}
          {neighbors.next ? (
            <Link href={`/portal/code/article/${neighbors.next.slug}?${libraryQs}`} className="scorp-link">
              {facadeCode.neighborNext} {neighbors.next.reference}
            </Link>
          ) : null}
        </nav>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--scorp-border)] pt-3">
        {onTogglePin ? (
          <button type="button" className="scorp-btn-secondary min-h-[38px] text-xs" onClick={onTogglePin}>
            {pinned ? facadeCode.unpinArticle : facadeCode.pinArticle}
          </button>
        ) : null}
        <button type="button" className="scorp-btn-secondary min-h-[38px] text-xs" onClick={() => void copyCitation()}>
          {facadeCode.copyCitation}
        </button>
        {sentenceHref ? (
          <Link href={sentenceHref} className="scorp-btn-secondary inline-flex min-h-[38px] items-center px-3 text-xs">
            {facadeCode.simulateSentence}
          </Link>
        ) : null}
        {inf ? (
          <button
            type="button"
            className="scorp-btn-secondary min-h-[38px] text-xs"
            onClick={() => setMatterOpen(true)}
          >
            {facadeCode.addToMatter}
          </button>
        ) : null}
        {pinMatter ? (
          <Link href={articleHref} className="scorp-btn-secondary inline-flex min-h-[38px] items-center px-3 text-xs">
            {facadeCode.openArticlePin}
          </Link>
        ) : null}
      </div>

      {toast ? <p className="mt-2 text-xs text-[var(--scorp-gold)]">{toast}</p> : null}

      {inf && matterOpen ? (
        <CodeAddToMatterDialog
          infractionId={inf.id}
          corpusKey={corpusKey}
          chargeLabel={inf.label}
          onClose={() => setMatterOpen(false)}
        />
      ) : null}
    </article>
  );
}