import fs from "node:fs";
import path from "node:path";

function envContractsContentRoot(): string | null {
  const raw =
    process.env.SCORP_CONTRACTS_CONTENT_ROOT?.trim() ||
    process.env.KHALANDRAS_SCORP_CONTENT_ROOT?.trim() ||
    "";
  return raw || null;
}

export function contractsContentRoot(): string {
  const fromEnv = envContractsContentRoot();
  const candidates = [
    ...(fromEnv ? [fromEnv] : []),
    path.join(process.cwd(), "content/scorp-law/contracts"),
    path.join(process.cwd(), "../../content/scorp-law/contracts"),
    path.join(__dirname, "../../../../../content/scorp-law/contracts"),
  ];
  for (const root of candidates) {
    if (fs.existsSync(path.join(root, "grille.json"))) return root;
  }
  throw new Error("Contrats : content/scorp-law/contracts introuvable");
}