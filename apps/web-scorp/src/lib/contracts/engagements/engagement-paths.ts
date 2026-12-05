import fs from "node:fs";
import path from "node:path";

const REL = "content/scorp-law/engagements";

export function engagementsContentRoot(): string {
  const candidates = [
    path.join(process.cwd(), REL),
    path.join(process.cwd(), "../../", REL),
    path.join(__dirname, "../../../../../", REL),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "catalog.json"))) return dir;
  }
  throw new Error("Engagements : content/scorp-law/engagements introuvable");
}

/** Compat ancien chemin mandates. */
export function mandatesContentRoot(): string {
  const root = engagementsContentRoot();
  const legacy = path.join(process.cwd(), "content/scorp-law/mandates");
  if (fs.existsSync(legacy)) return legacy;
  return root;
}