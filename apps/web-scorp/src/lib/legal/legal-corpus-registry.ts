import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import type { CorpusRegistryEntry, LegalCorpusKey } from "@/lib/legal/legal-corpus-shared";

export type CorporaRegistry = {
  defaultCorpusKey: LegalCorpusKey;
  cookieName: string;
  corpora: CorpusRegistryEntry[];
};

let registryCache: CorporaRegistry | null = null;

function corporaJsonPath(): string {
  const candidates = [
    path.join(process.cwd(), "content/scorp-law/legal/corpora.json"),
    path.join(process.cwd(), "../../content/scorp-law/legal/corpora.json"),
    path.join(process.cwd(), "../../../content/scorp-law/legal/corpora.json"),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  throw new Error("corpora.json introuvable");
}

export function loadCorporaRegistry(): CorporaRegistry {
  if (registryCache) return registryCache;
  registryCache = JSON.parse(readFileSync(corporaJsonPath(), "utf8")) as CorporaRegistry;
  return registryCache;
}

export function listCorpora(): CorpusRegistryEntry[] {
  return loadCorporaRegistry().corpora;
}

export function listActiveCorpora(): CorpusRegistryEntry[] {
  return listCorpora().filter((c) => !c.deprecated);
}

/** Rebond legacy si corpus deprecated (serveur, registry disque). */
export function normalizePortalCorpusKey(key: LegalCorpusKey): LegalCorpusKey {
  const def = loadCorporaRegistry().defaultCorpusKey;
  try {
    const entry = getCorpusEntry(key);
    if (entry.deprecated) return def;
    return key;
  } catch {
    return def;
  }
}

export function getCorpusEntry(corpusKey: LegalCorpusKey): CorpusRegistryEntry {
  const entry = listCorpora().find((c) => c.corpusKey === corpusKey);
  if (!entry) throw new Error(`Corpus inconnu: ${corpusKey}`);
  return entry;
}