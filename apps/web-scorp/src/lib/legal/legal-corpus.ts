/** Barrel serveur : registry disque + helpers partagés. */
export type {
  CorpusRegistryEntry,
  LegalCorpusKey,
  ResolveCorpusInput,
} from "@/lib/legal/legal-corpus-shared";

export {
  appendCorpusToSearchParams,
  codeArticleHref,
  codePortalHref,
  corpusCookieName,
  corpusQuerySuffix,
  defaultCorpusKey,
  defaultMatterCorpusKey,
  isLegalCorpusKey,
  resolveCorpusKey,
} from "@/lib/legal/legal-corpus-shared";

export {
  getCorpusEntry,
  listActiveCorpora,
  listCorpora,
  loadCorporaRegistry,
  normalizePortalCorpusKey,
  type CorporaRegistry,
} from "@/lib/legal/legal-corpus-registry";