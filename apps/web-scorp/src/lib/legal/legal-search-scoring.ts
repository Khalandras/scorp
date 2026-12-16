import { normalizeReferenceForMatch } from "@/lib/legal/legal-reference";

const STOPWORDS = new Set([
  "les",
  "des",
  "une",
  "dans",
  "pour",
  "par",
  "sur",
  "avec",
  "est",
  "sont",
  "qui",
  "que",
  "quels",
  "quelles",
  "comment",
  "quoi",
  "aux",
  "ses",
  "leur",
  "cette",
  "ces",
  "du",
  "de",
  "la",
  "le",
  "un",
  "et",
  "ou",
  "ne",
  "pas",
  "plus",
  "tout",
  "tous",
  "peut",
  "être",
  "sous",
  "entre",
  "lors",
  "dont",
  "comme",
  "mais",
  "nos",
  "vos",
]);

export function getSignificantTerms(question: string): string[] {
  const raw = question
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => {
      if (!w) return false;
      if (/^\d+$/.test(w)) return true;
      return w.length > 2 && !STOPWORDS.has(w);
    });
  return [...new Set(raw)];
}

type ArticleRow = {
  reference: string;
  title: string;
  body: string;
  workKey: string;
  sortOrder: number;
};

const WORK_PRIORITY: Record<string, number> = {
  "seven-code-penal-crimes-et-peines": 0,
  "seven-liste-des-infractions": 1,
  "seven-code-procedure-criminelle": 2,
};

export function scoreArticle(
  row: ArticleRow,
  significant: string[],
  rawQuery: string,
): number {
  const refNorm = normalizeReferenceForMatch(row.reference).toLowerCase();
  const title = row.title.toLowerCase();
  const body = row.body.toLowerCase();
  const q = rawQuery.trim().toLowerCase();

  let score = 0;

  if (q && (refNorm === q || title === q)) score += 500;
  if (q && refNorm.includes(q)) score += 200;
  if (q && title.includes(q)) score += 80;

  if (significant.length === 0) {
    const priority = WORK_PRIORITY[row.workKey] ?? 50;
    return score + (100 - priority) * 0.01;
  }

  let matched = 0;
  for (const t of significant) {
    const inTitle = title.includes(t);
    const inBody = body.includes(t);
    const inRef = refNorm.includes(t);
    if (inTitle || inBody || inRef) matched += 1;
  }

  if (matched === significant.length) score += 120;
  else if (matched > 0) score += 30 * matched;
  else score -= 50;

  score += (100 - (WORK_PRIORITY[row.workKey] ?? 50)) * 0.1;
  score -= row.sortOrder * 0.0001;

  return score;
}

export function referenceMatchTier(reference: string, core: string): "exact" | "derived" | "other" {
  const norm = normalizeReferenceForMatch(reference);
  if (norm === core) return "exact";
  const re = new RegExp(`^${core.replace(/\./g, "\\.")}(?:[.\\-]\\d+)?$`);
  if (re.test(norm) || norm.startsWith(`${core}.`) || norm.startsWith(`${core}-`)) return "derived";
  if (norm.includes(core)) return "derived";
  return "other";
}