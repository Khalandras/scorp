import { loadSentenceCorpus } from "@/lib/legal/seven-sentence/load-corpus";
import type { SevenInfraction } from "@/lib/legal/seven-sentence/types";
import { normalizeReferenceForMatch } from "@/lib/legal/legal-reference";
export { infractionBannerSummary } from "@/lib/legal/legal-article-infraction-banner";

const cache = new Map<string, Map<string, SevenInfraction | null>>();

function articleKey(reference: string): string {
  return normalizeReferenceForMatch(reference).toLowerCase();
}

export function findInfractionForArticle(reference: string, corpusKey: string): SevenInfraction | null {
  let byCorpus = cache.get(corpusKey);
  if (!byCorpus) {
    byCorpus = new Map();
    cache.set(corpusKey, byCorpus);
  }
  const key = articleKey(reference);
  if (byCorpus.has(key)) return byCorpus.get(key) ?? null;

  const { infractions } = loadSentenceCorpus(corpusKey);
  const hit =
    infractions.find((i) => articleKey(i.article) === key) ??
    infractions.find((i) => articleKey(i.article).includes(key) || key.includes(articleKey(i.article))) ??
    null;
  byCorpus.set(key, hit);
  return hit;
}