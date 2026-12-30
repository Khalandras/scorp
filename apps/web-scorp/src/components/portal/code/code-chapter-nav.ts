import { editorialPrismaFilters, normalizeChapterLabel } from "@/lib/legal/code-editorial";
import { scorpDb } from "@khalandras/db-scorp";
import type { LegalWorkKey } from "@/lib/legal/works";

export type ChapterArticleLink = { slug: string; reference: string };

export type ChapterTreeGroup = {
  chapterPath: string;
  label: string;
  count: number;
  articles: ChapterArticleLink[];
  sortOrder: number;
};

/** @deprecated utiliser buildChapterTree */
export type ChapterTreeNode = { chapterPath: string; count: number };

export async function buildChapterTree(
  workKey: LegalWorkKey,
  showRaw = false,
  corpusKey?: string,
): Promise<ChapterTreeGroup[]> {
  const rows = await scorpDb.legalArticle.findMany({
    where: {
      workKey,
      ...(corpusKey ? { corpusKey } : {}),
      chapterPath: { not: null },
      AND: editorialPrismaFilters(showRaw),
    },
    select: { slug: true, reference: true, chapterPath: true, sortOrder: true },
    orderBy: [{ sortOrder: "asc" }, { reference: "asc" }],
  });

  const map = new Map<string, ChapterTreeGroup>();
  for (const r of rows) {
    const cp = r.chapterPath!;
    let g = map.get(cp);
    if (!g) {
      g = {
        chapterPath: cp,
        label: normalizeChapterLabel(cp),
        count: 0,
        articles: [],
        sortOrder: r.sortOrder,
      };
      map.set(cp, g);
    }
    g.count += 1;
    g.articles.push({ slug: r.slug, reference: r.reference });
    if (r.sortOrder < g.sortOrder) g.sortOrder = r.sortOrder;
  }

  return [...map.values()].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, "fr"));
}

export async function listChapterTreeForWork(workKey: LegalWorkKey): Promise<ChapterTreeNode[]> {
  const tree = await buildChapterTree(workKey, false);
  return tree.map((g) => ({ chapterPath: g.chapterPath, count: g.count }));
}