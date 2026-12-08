import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type CorpusRegistryEntry = {
  corpusKey: string;
  label: string;
  shortLabel: string;
  spreadsheetId: string;
  spreadsheetUrl: string;
  sourceDir: string;
  deprecated: boolean;
  defaultForNewMatters: boolean;
};

export type CorporaRegistry = {
  defaultCorpusKey: string;
  cookieName: string;
  corpora: CorpusRegistryEntry[];
};

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function repoRootDir(): string {
  return repoRoot;
}

export function loadCorporaRegistry(): CorporaRegistry {
  const p = path.join(repoRoot, "content/scorp-law/legal/corpora.json");
  return JSON.parse(readFileSync(p, "utf8")) as CorporaRegistry;
}

export function getCorpusEntry(corpusKey: string): CorpusRegistryEntry {
  const reg = loadCorporaRegistry();
  const entry = reg.corpora.find((c) => c.corpusKey === corpusKey);
  if (!entry) throw new Error(`Corpus inconnu: ${corpusKey}`);
  return entry;
}

export function resolveSourceDir(corpusKey: string): string {
  const rel = getCorpusEntry(corpusKey).sourceDir;
  return path.join(repoRoot, rel);
}