import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export function sentenceSevenContentRoot(): string {
  const candidates = [
    path.join(process.cwd(), "content/scorp-law/sentence-seven"),
    path.join(process.cwd(), "../../content/scorp-law/sentence-seven"),
    path.join(here, "../../../../../content/scorp-law/sentence-seven"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(path.join(p, "infractions.json"))) return p;
  }
  throw new Error("Corpus calculateur : content/scorp-law/sentence-seven introuvable");
}