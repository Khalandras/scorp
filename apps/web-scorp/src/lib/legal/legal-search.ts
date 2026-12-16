import { scorpDb } from "@khalandras/db-scorp";
import type { LegalWorkKey } from "@/lib/legal/works";
import {
  normalizeReferenceForMatch,
  parseLegalReference,
  referenceVariants,
} from "@/lib/legal/legal-reference";
import { escapeHtml } from "@/lib/legal/legal-ref-map";
import { expandWithSynonymGroups } from "@/lib/legal/legal-search-synonyms";
import { getSignificantTerms, referenceMatchTier, scoreArticle } from "@/lib/legal/legal-search-scoring";

export type LegalSearchHit = {
  id: string;
  slug: string;
  reference: string;
  title: string;
  workKey: string;
  chapterPath: string | null;
  body: string;
  sortOrder: number;
  score: number;
  excerpt: string;
};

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
  "sont",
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

const WORK_PRIORITY: Record<string, number> = {
  "seven-code-penal-crimes-et-peines": 0,
  "seven-liste-des-infractions": 1,
  "seven-code-procedure-criminelle": 2,
  "seven-constitution": 3,
  "seven-code-de-la-route": 4,
  "seven-code-de-l-irs": 5,
  "peines-2021": 10,
  "penal-procedure-2021": 11,
  "civil-2021": 12,
  "route-2021": 13,
  "constitution-us-2021": 14,
  "constitution-equiv-2021": 15,
};

export function expandQueryTerms(question: string): string[] {
  const raw = question
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));

  const expanded = new Set(raw);
  for (const w of expandWithSynonymGroups(raw)) expanded.add(w);
  return [...expanded];
}

export function highlightTermsForQuery(query: string): string[] {
  const sig = getSignificantTerms(query);
  const exp = expandQueryTerms(query);
  return [...new Set([...sig, ...exp])];
}

export function buildExcerpt(body: string, terms: string[], radius = 260): string {
  const lower = body.toLowerCase();
  let idx = -1;
  for (const t of terms) {
    const i = lower.indexOf(t.toLowerCase());
    if (i >= 0) {
      idx = i;
      break;
    }
  }
  if (idx < 0) return body.slice(0, radius).trim() + (body.length > radius ? "…" : "");
  const start = Math.max(0, idx - Math.floor(radius / 3));
  const end = Math.min(body.length, idx + Math.floor((radius * 2) / 3));
  let excerpt = body.slice(start, end).trim();
  if (start > 0) excerpt = "…" + excerpt;
  if (end < body.length) excerpt += "…";
  return excerpt;
}

export function highlightEscapedText(escaped: string, terms: string[]): string {
  let out = escaped;
  for (const t of terms.sort((a, b) => b.length - a.length)) {
    if (t.length < 3) continue;
    const needle = escapeHtml(t);
    const re = new RegExp(`(${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    out = out.replace(re, "<mark>$1</mark>");
  }
  return out;
}

/** Texte brut : échappement HTML puis surlignage. */
export function highlightExcerpt(excerpt: string, terms: string[]): string {
  return highlightEscapedText(escapeHtml(excerpt), terms);
}

/** HTML déjà sûr (ex. corps avec liens échappés) : surligne sans toucher aux balises. */
export function highlightSafeHtml(html: string, terms: string[]): string {
  const parts = html.split(/(<[^>]+>)/g);
  return parts.map((part) => (part.startsWith("<") ? part : highlightEscapedText(part, terms))).join("");
}

export function buildExtractiveSummary(hits: LegalSearchHit[], _question: string): string[] {
  const bullets: string[] = [];
  for (const h of hits.slice(0, 5)) {
    const sentences = h.body.split(/(?<=[.!?])\s+/);
    const pick = sentences.find((s) => s.length > 40) ?? sentences[0] ?? h.title;
    bullets.push(`${h.reference} : ${pick.slice(0, 220).trim()}${pick.length > 220 ? "…" : ""}`);
  }
  return bullets;
}

export async function resolveReferenceArticles(
  refKey: string,
  workKey?: string | null,
  corpusKey?: string | null,
) {
  const core = normalizeReferenceForMatch(refKey);
  const variants = referenceVariants(core);
  const rows = await scorpDb.legalArticle.findMany({
    where: {
      ...(corpusKey ? { corpusKey } : {}),
      ...(workKey ? { workKey } : {}),
      OR: variants.flatMap((v) => [
        { reference: { equals: v, mode: "insensitive" as const } },
        { reference: { contains: core, mode: "insensitive" as const } },
      ]),
    },
    orderBy: [{ sortOrder: "asc" }],
  });
  return rows.sort((a, b) => (WORK_PRIORITY[a.workKey] ?? 99) - (WORK_PRIORITY[b.workKey] ?? 99));
}

async function findArticlesCitingReference(
  core: string,
  opts: { corpusKey: string; workKey?: string | null },
  limit = 25,
) {
  const patterns = [`Art. ${core}`, `Article ${core}`, `art. ${core}`, `article ${core}`];
  const rows = await scorpDb.legalArticle.findMany({
    where: {
      corpusKey: opts.corpusKey,
      ...(opts.workKey ? { workKey: opts.workKey } : {}),
      OR: patterns.map((p) => ({ body: { contains: p, mode: "insensitive" as const } })),
    },
    take: limit,
    orderBy: { sortOrder: "asc" },
  });
  return rows;
}

export async function searchReferenceRanked(
  refKey: string,
  opts: Pick<SearchOpts, "scope" | "workKey" | "corpusKey" | "limit" | "offset">,
): Promise<{ hits: LegalSearchHit[]; totalCount: number }> {
  const core = normalizeReferenceForMatch(refKey);
  const workFilter = opts.scope === "work" && opts.workKey ? opts.workKey : null;
  const base = await resolveReferenceArticles(refKey, workFilter, opts.corpusKey);
  const citing = await findArticlesCitingReference(core, {
    corpusKey: opts.corpusKey,
    workKey: workFilter,
  });

  const seen = new Set<string>();
  const merged: Array<{ row: (typeof base)[0]; tier: "exact" | "derived" | "cite" }> = [];

  for (const row of base) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    const tier = referenceMatchTier(row.reference, core);
    if (tier === "exact") merged.push({ row, tier: "exact" });
    else merged.push({ row, tier: "derived" });
  }
  for (const row of citing) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    merged.push({ row, tier: "cite" });
  }

  merged.sort((a, b) => {
    const rank = (t: string) => (t === "exact" ? 0 : t === "derived" ? 1 : 2);
    const d = rank(a.tier) - rank(b.tier);
    if (d !== 0) return d;
    return a.row.sortOrder - b.row.sortOrder;
  });

  const terms = expandQueryTerms(refKey);
  const significant = getSignificantTerms(refKey);
  const scored = merged.map(({ row, tier }) => {
    let score = scoreArticle(row, significant, refKey);
    if (tier === "exact") score += 800;
    if (tier === "derived") score += 400;
    if (tier === "cite") score += 150;
    return toHit(row, score, terms);
  });

  const totalCount = scored.length;
  const offset = opts.offset ?? 0;
  const limit = opts.limit ?? 45;
  const hits = scored.slice(offset, offset + limit);
  return { hits, totalCount };
}

type SearchOpts = {
  q: string;
  scope: "all" | "work";
  workKey?: LegalWorkKey | null;
  corpusKey: string;
  limit?: number;
  offset?: number;
};

let ftsAvailable: boolean | null = null;

async function checkFts(): Promise<boolean> {
  if (ftsAvailable !== null) return ftsAvailable;
  try {
    await scorpDb.$queryRaw`SELECT "searchVector" FROM "LegalArticle" LIMIT 1`;
    ftsAvailable = true;
  } catch {
    ftsAvailable = false;
  }
  return ftsAvailable;
}

function toHit(
  row: {
    id: string;
    slug: string;
    reference: string;
    title: string;
    workKey: string;
    chapterPath: string | null;
    body: string;
    sortOrder: number;
  },
  score: number,
  terms: string[],
): LegalSearchHit {
  return {
    ...row,
    score,
    excerpt: buildExcerpt(row.body, terms),
  };
}

const CANDIDATE_POOL_MAX = 2500;

type ArticleRow = {
  id: string;
  slug: string;
  reference: string;
  title: string;
  workKey: string;
  chapterPath: string | null;
  body: string;
  sortOrder: number;
};

async function fetchCandidatePool(opts: SearchOpts, terms: string[]): Promise<ArticleRow[]> {
  const q = opts.q.trim();
  const workFilter = opts.scope === "work" && opts.workKey ? opts.workKey : null;
  const corpusFilter = opts.corpusKey;
  const searchTerms = terms.length ? terms.slice(0, 16) : [q];

  if (await checkFts()) {
    const safe = searchTerms
      .map((t) => t.replace(/[^\p{L}\p{N}]+/gu, "").trim())
      .filter((t) => t.length > 1);
    const orQuery = (safe.length ? safe : [q.replace(/[^\p{L}\p{N}]+/gu, "")]).join(" | ");
    if (orQuery.trim()) {
      try {
        type RawRow = ArticleRow & { score: number };
        const rows = workFilter
          ? await scorpDb.$queryRaw<RawRow[]>`
              SELECT id, slug, reference, title, "workKey", "chapterPath", body, "sortOrder"
              FROM "LegalArticle"
              WHERE "searchVector" @@ to_tsquery('french', ${orQuery})
                AND "corpusKey" = ${corpusFilter}
                AND "workKey" = ${workFilter}
              LIMIT ${CANDIDATE_POOL_MAX}
            `
          : await scorpDb.$queryRaw<RawRow[]>`
              SELECT id, slug, reference, title, "workKey", "chapterPath", body, "sortOrder"
              FROM "LegalArticle"
              WHERE "searchVector" @@ to_tsquery('french', ${orQuery})
                AND "corpusKey" = ${corpusFilter}
              LIMIT ${CANDIDATE_POOL_MAX}
            `;
        if (rows.length > 0) return rows;
      } catch {
        /* fallback contains */
      }
    }
  }

  const where = {
    corpusKey: opts.corpusKey,
    ...(opts.scope === "work" && opts.workKey ? { workKey: opts.workKey } : {}),
    OR: [
      { reference: { contains: q, mode: "insensitive" as const } },
      { title: { contains: q, mode: "insensitive" as const } },
      { body: { contains: q, mode: "insensitive" as const } },
      ...searchTerms.flatMap((t) => [
        { title: { contains: t, mode: "insensitive" as const } },
        { body: { contains: t, mode: "insensitive" as const } },
      ]),
    ],
  };
  return scorpDb.legalArticle.findMany({
    where,
    orderBy: [{ sortOrder: "asc" }],
    take: CANDIDATE_POOL_MAX,
  });
}

async function searchTextRanked(opts: SearchOpts): Promise<{ hits: LegalSearchHit[]; totalCount: number }> {
  const q = opts.q.trim();
  const terms = expandQueryTerms(q);
  const significant = getSignificantTerms(q);
  const pool = await fetchCandidatePool(opts, terms);
  const scored = pool
    .map((row) => toHit(row, scoreArticle(row, significant, q), terms))
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score || a.sortOrder - b.sortOrder);

  const totalCount = scored.length;
  const offset = opts.offset ?? 0;
  const limit = opts.limit ?? 45;
  return { hits: scored.slice(offset, offset + limit), totalCount };
}

export async function searchArticles(opts: SearchOpts): Promise<{
  hits: LegalSearchHit[];
  resolvedReference: string | null;
  uniqueSlug: string | null;
  totalCount: number;
}> {
  const q = opts.q.trim();
  if (!q) return { hits: [], resolvedReference: null, uniqueSlug: null, totalCount: 0 };

  const ref = parseLegalReference(q);
  if (ref) {
    const { hits, totalCount } = await searchReferenceRanked(ref, opts);
    return {
      hits,
      resolvedReference: ref,
      uniqueSlug: null,
      totalCount,
    };
  }

  const { hits, totalCount } = await searchTextRanked(opts);
  return { hits, resolvedReference: null, uniqueSlug: null, totalCount };
}

export async function resolveSuggestedReference(label: string, corpusKey?: string | null) {
  const m = label.match(/(\d+(?:\.\d+)+)/);
  if (!m) return [];
  return resolveReferenceArticles(m[1]!, null, corpusKey ?? undefined);
}
