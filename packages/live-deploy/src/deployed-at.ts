import { readFileSync } from "node:fs";
import { join } from "node:path";

export function getDeployedAt(): string | null {
  const fromEnv = process.env.DEPLOYED_AT?.trim();
  if (fromEnv) return fromEnv;

  const root = process.env.KHALANDRAS_RELEASE_ROOT?.trim();
  if (!root) return null;

  try {
    const raw = readFileSync(join(root, "deployed-at.iso"), "utf8").trim();
    return raw || null;
  } catch {
    return null;
  }
}