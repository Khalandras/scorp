import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultCorpusKey } from "@/lib/legal/legal-corpus";

const here = path.dirname(fileURLToPath(import.meta.url));

function sentenceSevenRoot(): string {
  const candidates = [
    path.join(process.cwd(), "content/scorp-law/sentence-seven"),
    path.join(process.cwd(), "../../content/scorp-law/sentence-seven"),
    path.join(here, "../../../../../content/scorp-law/sentence-seven"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Corpus calculateur : content/scorp-law/sentence-seven introuvable");
}

export function sentenceSevenContentRoot(corpusKey?: string): string {
  const root = sentenceSevenRoot();
  const key = corpusKey ?? defaultCorpusKey();
  const scoped = path.join(root, key);
  if (fs.existsSync(path.join(scoped, "infractions.json"))) return scoped;
  const legacyFlat = path.join(root, "infractions.json");
  if (fs.existsSync(legacyFlat)) return root;
  throw new Error(`Corpus calculateur introuvable pour ${key}`);
}