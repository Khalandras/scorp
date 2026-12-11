import fs from "node:fs";
import path from "node:path";

const REL = "content/scorp-law/legal-acts";

export function legalActsContentRoot(): string {
  const candidates = [
    path.join(process.cwd(), REL),
    path.join(process.cwd(), "../../", REL),
    path.join(__dirname, "../../../../../", REL),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "catalog.json"))) return dir;
  }
  throw new Error("legal-acts : content/scorp-law/legal-acts introuvable");
}