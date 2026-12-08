import type { SevenInfraction } from "@/lib/legal/seven-sentence/types";
import { loadSentenceCorpus } from "@/lib/legal/seven-sentence/load-corpus";

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function searchInfractions(q: string, limit = 12, corpusKey?: string): SevenInfraction[] {
  const query = norm(q.trim());
  if (query.length < 2) return [];
  const { infractions } = loadSentenceCorpus(corpusKey);
  const scored: { inf: SevenInfraction; score: number }[] = [];
  for (const inf of infractions) {
    const hay = norm(`${inf.id} ${inf.article} ${inf.label} ${inf.category}`);
    if (!hay.includes(query) && !query.split(/\s+/).every((t) => hay.includes(t))) continue;
    let score = 0;
    if (norm(inf.id) === query || norm(inf.article) === query) score += 100;
    if (norm(inf.label).startsWith(query)) score += 50;
    if (hay.includes(query)) score += 10;
    scored.push({ inf, score });
  }
  scored.sort((a, b) => b.score - a.score || a.inf.label.localeCompare(b.inf.label));
  return scored.slice(0, limit).map((s) => s.inf);
}