import { scorpDb } from "@khalandras/db-scorp";

export type ArticleNeighbor = { slug: string; reference: string };
export type ArticleNeighbors = { prev?: ArticleNeighbor; next?: ArticleNeighbor };

type HitLike = { slug: string; workKey: string; sortOrder: number };

export async function neighborsBySlug(
  hits: HitLike[],
  corpusKey: string,
): Promise<Map<string, ArticleNeighbors>> {
  const out = new Map<string, ArticleNeighbors>();
  if (hits.length === 0) return out;

  const workKeys = [...new Set(hits.map((h) => h.workKey))];
  const chains = await Promise.all(
    workKeys.map((workKey) =>
      scorpDb.legalArticle.findMany({
        where: { workKey, corpusKey },
        select: { slug: true, reference: true, sortOrder: true },
        orderBy: { sortOrder: "asc" },
      }),
    ),
  );

  const hitSlugs = new Set(hits.map((h) => h.slug));
  for (const rows of chains) {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      if (!hitSlugs.has(row.slug)) continue;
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

export function buildFromAskQs(opts: {
  q?: string;
  work?: string;
  pinMatter?: string;
  corpus?: string;
}): string {
  const p = new URLSearchParams();
  p.set("from", "ask");
  if (opts.q) p.set("q", opts.q);
  if (opts.work) p.set("work", opts.work);
  if (opts.pinMatter) p.set("pinMatter", opts.pinMatter);
  if (opts.corpus) p.set("corpus", opts.corpus);
  return p.toString();
}
