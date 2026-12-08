import { scorpDb } from "@khalandras/db-scorp";
import type { LegalWorkKey } from "@/lib/legal/works";
import {
  normalizeReferenceForMatch,
  parseLegalReference,
  referenceVariants,
} from "@/lib/legal/legal-reference";
import { escapeHtml } from "@/lib/legal/legal-ref-map";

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

const SYNONYMS: Record<string, string[]> = {
  procureur: ["procureur", "bureau", "procureur général", "2.1.2"],
  perquisition: ["perquisition", "fouille", "3.2"],
  mandat: ["mandat", "2.1.4"],
  droits: ["droits", "accusé", "suspect", "2.1.5", "notification"],
  meurtre: ["meurtre", "homicide", "1.1.1"],
  rétention: ["rétention", "arrestation", "garde", "3.1"],
  vice: ["vice", "procédure", "4.1"],
};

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

  const expanded = new Set<string>();
  for (const w of raw) {
    expanded.add(w);
    for (const [key, syns] of Object.entries(SYNONYMS)) {
      if (w.includes(key) || key.includes(w)) syns.forEach((s) => expanded.add(s));
    }
  }
  return [...expanded];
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

function highlightEscapedText(escaped: string, terms: string[]): string {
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

async function searchFts(opts: SearchOpts, terms: string[]): Promise<LegalSearchHit[]> {
  const limit = opts.limit ?? 15;
  const offset = opts.offset ?? 0;
  const ftsQuery = terms.slice(0, 12).join(" ");
  if (!ftsQuery.trim()) return [];

  const workFilter = opts.scope === "work" && opts.workKey ? opts.workKey : null;
  const corpusFilter = opts.corpusKey;

  type RawRow = {
    id: string;
    slug: string;
    reference: string;
    title: string;
    workKey: string;
    chapterPath: string | null;
    body: string;
    sortOrder: number;
    score: number;
  };

  const rows = workFilter
    ? await scorpDb.$queryRaw<RawRow[]>`
        SELECT id, slug, reference, title, "workKey", "chapterPath", body, "sortOrder",
               ts_rank_cd("searchVector", plainto_tsquery('french', ${ftsQuery}))::float AS score
        FROM "LegalArticle"
        WHERE "searchVector" @@ plainto_tsquery('french', ${ftsQuery})
          AND "corpusKey" = ${corpusFilter}
          AND "workKey" = ${workFilter}
        ORDER BY score DESC, "sortOrder" ASC
        LIMIT ${limit} OFFSET ${offset}
      `
    : await scorpDb.$queryRaw<RawRow[]>`
        SELECT id, slug, reference, title, "workKey", "chapterPath", body, "sortOrder",
               ts_rank_cd("searchVector", plainto_tsquery('french', ${ftsQuery}))::float AS score
        FROM "LegalArticle"
        WHERE "searchVector" @@ plainto_tsquery('french', ${ftsQuery})
          AND "corpusKey" = ${corpusFilter}
        ORDER BY score DESC, "sortOrder" ASC
        LIMIT ${limit} OFFSET ${offset}
      `;

  return rows.map((r) => toHit(r, Number(r.score) || 0, terms));
}

async function searchContains(opts: SearchOpts, terms: string[]): Promise<LegalSearchHit[]> {
  const limit = opts.limit ?? 15;
  const offset = opts.offset ?? 0;
  const q = opts.q.trim();
  const where = {
    corpusKey: opts.corpusKey,
    ...(opts.scope === "work" && opts.workKey ? { workKey: opts.workKey } : {}),
    OR: [
      { reference: { contains: q, mode: "insensitive" as const } },
      { title: { contains: q, mode: "insensitive" as const } },
      { body: { contains: q, mode: "insensitive" as const } },
      ...terms.flatMap((t) => [
        { title: { contains: t, mode: "insensitive" as const } },
        { body: { contains: t, mode: "insensitive" as const } },
      ]),
    ],
  };
  const rows = await scorpDb.legalArticle.findMany({
    where,
    orderBy: [{ sortOrder: "asc" }],
    skip: offset,
    take: limit,
  });
  return rows.map((r, i) => toHit(r, 1 - i * 0.01, terms));
}

export async function searchArticles(opts: SearchOpts): Promise<{
  hits: LegalSearchHit[];
  resolvedReference: string | null;
  uniqueSlug: string | null;
}> {
  const q = opts.q.trim();
  if (!q) return { hits: [], resolvedReference: null, uniqueSlug: null };

  const ref = parseLegalReference(q);
  if (ref) {
    const resolved = await resolveReferenceArticles(
      ref,
      opts.scope === "work" ? opts.workKey : null,
      opts.corpusKey,
    );
    const terms = expandQueryTerms(q);
    const hits = resolved.map((r, i) => toHit(r, 10 - i, terms));
    return {
      hits,
      resolvedReference: ref,
      uniqueSlug: hits.length === 1 ? hits[0]!.slug : null,
    };
  }

  const terms = expandQueryTerms(q);
  let hits: LegalSearchHit[] = [];

  if (await checkFts()) {
    try {
      hits = await searchFts(opts, terms.length ? terms : [q]);
    } catch {
      hits = [];
    }
  }
  if (hits.length === 0) hits = await searchContains(opts, terms.length ? terms : [q]);

  return { hits, resolvedReference: null, uniqueSlug: null };
}

export async function resolveSuggestedReference(label: string, corpusKey?: string | null) {
  const m = label.match(/(\d+(?:\.\d+)+)/);
  if (!m) return [];
  return resolveReferenceArticles(m[1]!, null, corpusKey ?? undefined);
}
