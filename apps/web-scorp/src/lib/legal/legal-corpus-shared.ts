/**
 * Helpers corpus Seven WL sans accès disque (safe client + server).
 * Tenir les constantes alignées sur content/scorp-law/legal/corpora.json.
 */

export type LegalCorpusKey = string;

export type CorpusRegistryEntry = {
  corpusKey: LegalCorpusKey;
  label: string;
  shortLabel: string;
  spreadsheetId: string;
  spreadsheetUrl: string;
  sourceDir: string;
  deprecated: boolean;
  defaultForNewMatters: boolean;
};

export const LEGAL_CORPUS_COOKIE_NAME = "scorp_legal_corpus";
export const LEGAL_DEFAULT_CORPUS_KEY = "seven-wl-legacy";
export const LEGAL_KNOWN_CORPUS_KEYS = ["seven-wl-legacy", "seven-wl-thomas"] as const;

/** Éditions retirées du portail ; rebond vers legacy dans resolveCorpusKey */
export const LEGAL_INACTIVE_CORPUS_KEYS = ["seven-wl-thomas"] as const;

export function isLegalCorpusKey(key: string | null | undefined): key is LegalCorpusKey {
  if (!key) return false;
  return (LEGAL_KNOWN_CORPUS_KEYS as readonly string[]).includes(key);
}

export function defaultCorpusKey(): LegalCorpusKey {
  return LEGAL_DEFAULT_CORPUS_KEY;
}

export function corpusCookieName(): string {
  return LEGAL_CORPUS_COOKIE_NAME;
}

export function defaultMatterCorpusKey(): LegalCorpusKey {
  return LEGAL_DEFAULT_CORPUS_KEY;
}

export type ResolveCorpusInput = {
  queryCorpus?: string | null;
  cookieCorpus?: string | null;
  matterCorpus?: string | null;
};

function normalizePortalCorpusKey(key: LegalCorpusKey): LegalCorpusKey {
  if ((LEGAL_INACTIVE_CORPUS_KEYS as readonly string[]).includes(key)) {
    return LEGAL_DEFAULT_CORPUS_KEY;
  }
  return key;
}

/** Priorité : affaire > query > cookie > défaut ; inactive -> legacy */
export function resolveCorpusKey(input: ResolveCorpusInput): LegalCorpusKey {
  const def = defaultCorpusKey();
  let key: LegalCorpusKey = def;
  if (input.matterCorpus && isLegalCorpusKey(input.matterCorpus)) key = input.matterCorpus;
  else if (input.queryCorpus && isLegalCorpusKey(input.queryCorpus)) key = input.queryCorpus;
  else if (input.cookieCorpus && isLegalCorpusKey(input.cookieCorpus)) key = input.cookieCorpus;
  return normalizePortalCorpusKey(key);
}

export function appendCorpusToSearchParams(
  params: URLSearchParams,
  corpusKey: LegalCorpusKey,
): URLSearchParams {
  params.set("corpus", corpusKey);
  return params;
}

export function corpusQuerySuffix(corpusKey: LegalCorpusKey, existing?: URLSearchParams): string {
  const p = existing ? new URLSearchParams(existing) : new URLSearchParams();
  p.set("corpus", corpusKey);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function codePortalHref(opts: {
  corpusKey: LegalCorpusKey;
  pinMatter?: string;
  work?: string;
  q?: string;
}): string {
  const p = new URLSearchParams();
  p.set("corpus", opts.corpusKey);
  if (opts.work) p.set("work", opts.work);
  if (opts.q) p.set("q", opts.q);
  if (opts.pinMatter) p.set("pinMatter", opts.pinMatter);
  return `/portal/code?${p.toString()}`;
}

export function codeArticleHref(slug: string, corpusKey: LegalCorpusKey, pinMatter?: string): string {
  const p = new URLSearchParams({ corpus: corpusKey });
  if (pinMatter) p.set("pinMatter", pinMatter);
  return `/portal/code/article/${slug}?${p.toString()}`;
}