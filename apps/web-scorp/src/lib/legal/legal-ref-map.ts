import { cache } from "react";
import { normalizeReferenceForMatch, parseLegalReference } from "@/lib/legal/legal-reference";
import { scorpDb } from "@khalandras/db-scorp";

export const LEGAL_REF_SPLIT = /(\b(?:art\.?|Art\.?)\s*\d+(?:\.\d+)*\b)/gi;

export type RefSlugRow = { slug: string; reference: string; workKey: string };
export type RefSlugMap = Map<string, string>;

const SLUG_MAP_TTL_MS = 90_000;
let slugMapCached: RefSlugRow[] | null = null;
let slugMapCachedAt = 0;

const workChainCache = new Map<
  string,
  { at: number; rows: { slug: string; reference: string; sortOrder: number }[] }
>();
const WORK_CHAIN_TTL_MS = 90_000;

async function fetchLegalRefSlugRows(): Promise<RefSlugRow[]> {
  return scorpDb.legalArticle.findMany({
    select: { slug: true, reference: true, workKey: true },
  });
}

export async function loadLegalRefSlugMap(): Promise<RefSlugRow[]> {
  const now = Date.now();
  if (slugMapCached && now - slugMapCachedAt < SLUG_MAP_TTL_MS) return slugMapCached;
  const rows = await fetchLegalRefSlugRows();
  slugMapCached = rows;
  slugMapCachedAt = now;
  return rows;
}

export const loadLegalRefSlugMapCached = cache(loadLegalRefSlugMap);

export function invalidateLegalRefSlugMapCache(): void {
  slugMapCached = null;
  slugMapCachedAt = 0;
  workChainCache.clear();
}

async function getWorkChain(workKey: string) {
  const now = Date.now();
  const hit = workChainCache.get(workKey);
  if (hit && now - hit.at < WORK_CHAIN_TTL_MS) return hit.rows;
  const rows = await scorpDb.legalArticle.findMany({
    where: { workKey },
    select: { slug: true, reference: true, sortOrder: true },
    orderBy: { sortOrder: "asc" },
  });
  workChainCache.set(workKey, { at: now, rows });
  return rows;
}

export type ArticleNeighbor = { slug: string; reference: string };
export type ArticleNeighbors = { prev?: ArticleNeighbor; next?: ArticleNeighbor };

export async function neighborsForHits(
  hits: { slug: string; workKey: string }[],
): Promise<Map<string, ArticleNeighbors>> {
  const out = new Map<string, ArticleNeighbors>();
  if (hits.length === 0) return out;
  const byWork = new Map<string, Set<string>>();
  for (const h of hits) {
    if (!byWork.has(h.workKey)) byWork.set(h.workKey, new Set());
    byWork.get(h.workKey)!.add(h.slug);
  }
  for (const [workKey, slugSet] of byWork) {
    const rows = await getWorkChain(workKey);
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      if (!slugSet.has(row.slug)) continue;
      const prev = i > 0 ? rows[i - 1] : undefined;
      const next = i < rows.length - 1 ? rows[i + 1] : undefined;
      out.set(row.slug, {
        prev: prev ? { slug: prev.slug, reference: prev.reference } : undefined,
        next: next ? { slug: next.slug, reference: next.reference } : undefined,
      });
    }
  }
  return out;
}

export function buildRefSlugMap(articles: RefSlugRow[], preferWorkKey?: string): RefSlugMap {
  const slugByRef = new Map<string, string>();
  for (const a of articles) {
    const core = normalizeReferenceForMatch(a.reference);
    if (!core) continue;
    const existing = slugByRef.get(core);
    if (!existing || a.workKey === preferWorkKey) slugByRef.set(core, a.slug);
  }
  return slugByRef;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildArticleHref(slug: string, extraQs?: string): string {
  return `/portal/code/article/${slug}${extraQs ? (extraQs.startsWith("?") ? extraQs : `?${extraQs}`) : ""}`;
}

export function bodyWithCrossRefLinksHtml(
  body: string,
  workKey: string,
  slugByRef: RefSlugMap,
  extraQs?: string,
): string {
  const parts = body.split(LEGAL_REF_SPLIT);
  let html = "";
  for (const part of parts) {
    if (!part) continue;
    const ref = parseLegalReference(part);
    if (ref) {
      const core = normalizeReferenceForMatch(ref);
      const slug = slugByRef.get(core);
      if (slug) {
        const href = buildArticleHref(slug, extraQs);
        html += `<a href="${escapeHtml(href)}" class="scorp-link text-[var(--scorp-gold)]">${escapeHtml(part)}</a>`;
        continue;
      }
    }
    html += escapeHtml(part);
  }
  return html;
}