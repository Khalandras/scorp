import type { LegalSearchHit } from "@/lib/legal/legal-search";
import { highlightExcerpt, highlightSafeHtml } from "@/lib/legal/legal-search";
import {
  buildFromAskQs,
  neighborsBySlug,
} from "@/lib/legal/legal-article-neighbors";
import {
  bodyWithCrossRefLinksHtml,
  buildArticleHref,
  buildRefSlugMap,
  loadLegalRefSlugMap,
} from "@/lib/legal/legal-ref-map";
import { AskSourceAccordion, type AskSourceItem } from "@/components/portal/AskSourceAccordion";

export async function AskSourceList({
  hits,
  terms,
  askReturnQs,
  corpusKey,
}: {
  hits: LegalSearchHit[];
  terms: string[];
  askReturnQs: { q: string; work: string; pinMatter?: string; corpus: string };
  corpusKey: string;
}) {
  const articles = await loadLegalRefSlugMap(corpusKey);
  const neighborMap = await neighborsBySlug(hits, corpusKey);
  const fromAsk = buildFromAskQs(askReturnQs);

  const items: AskSourceItem[] = hits.map((h) => {
    const slugMap = buildRefSlugMap(articles, h.workKey);
    const excerptHtml = highlightExcerpt(h.excerpt, terms);
    const bodyHtml = highlightSafeHtml(
      bodyWithCrossRefLinksHtml(h.body, h.workKey, slugMap, fromAsk),
      terms,
    );
    const ficheHref = buildArticleHref(h.slug, fromAsk);
    const nb = neighborMap.get(h.slug);
    return {
      slug: h.slug,
      reference: h.reference,
      title: h.title,
      workKey: h.workKey,
      excerptHtml,
      bodyHtml,
      ficheHref,
      prev: nb?.prev,
      next: nb?.next,
      prevHref: nb?.prev ? buildArticleHref(nb.prev.slug, fromAsk) : undefined,
      nextHref: nb?.next ? buildArticleHref(nb.next.slug, fromAsk) : undefined,
    };
  });

  return <AskSourceAccordion items={items} />;
}
