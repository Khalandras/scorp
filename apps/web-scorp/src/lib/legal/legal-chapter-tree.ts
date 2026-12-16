import { scorpDb } from "@khalandras/db-scorp";
import type { LegalWorkKey } from "@/lib/legal/works";

export type ChapterTreeNode = { chapterPath: string; count: number };

export async function listChapterTree(
  corpusKey: string,
  workKey: LegalWorkKey,
): Promise<ChapterTreeNode[]> {
  const rows = await scorpDb.legalArticle.groupBy({
    by: ["chapterPath"],
    where: { corpusKey, workKey, chapterPath: { not: null } },
    _count: { _all: true },
  });
  return rows
    .filter((r) => r.chapterPath)
    .map((r) => ({ chapterPath: r.chapterPath!, count: r._count._all }))
    .sort((a, b) => a.chapterPath.localeCompare(b.chapterPath, "fr"));
}