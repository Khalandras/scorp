import fs from "node:fs";
import path from "node:path";
import type { SevenInfraction } from "@/lib/legal/seven-sentence/types";
import { defaultCorpusKey } from "@/lib/legal/legal-corpus";
import { sentenceSevenContentRoot } from "@/lib/legal/seven-sentence/paths";

const cache = new Map<string, { infractions: SevenInfraction[]; version: string }>();

export function loadSentenceCorpus(corpusKey?: string): { infractions: SevenInfraction[]; version: string } {
  const key = corpusKey ?? defaultCorpusKey();
  const hit = cache.get(key);
  if (hit) return hit;

  const root = sentenceSevenContentRoot(key);
  const infractions = JSON.parse(
    fs.readFileSync(path.join(root, "infractions.json"), "utf8"),
  ) as SevenInfraction[];
  const meta = JSON.parse(fs.readFileSync(path.join(root, "meta.json"), "utf8")) as {
    importedAt?: string;
    corpusKey?: string;
  };
  const loaded = {
    infractions,
    version: meta.importedAt ?? meta.corpusKey ?? "unknown",
  };
  cache.set(key, loaded);
  return loaded;
}

export function getInfractionById(id: string, corpusKey?: string): SevenInfraction | null {
  return loadSentenceCorpus(corpusKey).infractions.find((i) => i.id === id) ?? null;
}