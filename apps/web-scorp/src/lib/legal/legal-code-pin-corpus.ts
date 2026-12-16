/** Vérifie qu'un article épinglé appartient au corpus courant (évite favoris cross-corpus). */
export function legalArticleMatchesCorpus(articleCorpusKey: string, resolvedCorpusKey: string): boolean {
  return articleCorpusKey.trim() === resolvedCorpusKey.trim();
}