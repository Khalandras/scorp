import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";

export const SCORP_ARBITRATION_ARTICLE: Omit<B2bCustomArticle, "sortOrder"> = {
  id: "b2b-clause-scorp-registry",
  title: "Arbitrage, enregistrement S·CORP. et litiges",
  body:
    "Les parties reconnaissent que le présent accord est enregistré sur l'infrastructure S·CORP. pour preuve et traçabilité. " +
    "En cas de différend sur son exécution ou son interprétation, elles s'efforceront d'abord d'un règlement amiable sous trente (30) jours. " +
    "À défaut, le litige pourra être porté devant le cabinet S·CORP. (médiation et arbitrage interne) ou devant les tribunaux compétents de l'État de San Andreas.",
};

export function ensureScorpArbitrationArticle(articles: B2bCustomArticle[]): B2bCustomArticle[] {
  if (articles.some((a) => a.id === SCORP_ARBITRATION_ARTICLE.id)) return articles;
  return [...articles, { ...SCORP_ARBITRATION_ARTICLE, sortOrder: articles.length }];
}