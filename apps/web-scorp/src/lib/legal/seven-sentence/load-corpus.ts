import fs from "node:fs";
import path from "node:path";
import type { SevenInfraction } from "@/lib/legal/seven-sentence/types";
import { sentenceSevenContentRoot } from "@/lib/legal/seven-sentence/paths";

let cache: { infractions: SevenInfraction[]; version: string } | null = null;

export function loadSentenceCorpus(): { infractions: SevenInfraction[]; version: string } {
  if (cache) return cache;
  const root = sentenceSevenContentRoot();
  const infractions = JSON.parse(
    fs.readFileSync(path.join(root, "infractions.json"), "utf8"),
  ) as SevenInfraction[];
  const meta = JSON.parse(fs.readFileSync(path.join(root, "meta.json"), "utf8")) as {
    importedAt?: string;
  };
  cache = {
    infractions,
    version: meta.importedAt ?? "unknown",
  };
  return cache;
}

export function getInfractionById(id: string): SevenInfraction | null {
  return loadSentenceCorpus().infractions.find((i) => i.id === id) ?? null;
}