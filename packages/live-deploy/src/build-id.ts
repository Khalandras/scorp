import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Identifiant de build côté serveur (route version, logs). */
export function getServerBuildId(): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_APP_BUILD_ID?.trim() ||
    process.env.NEXT_DEPLOYMENT_ID?.trim() ||
    process.env.GITHUB_SHA?.trim() ||
    process.env.GIT_COMMIT?.trim();
  if (fromEnv) return fromEnv;

  try {
    const cwd = process.cwd();
    const buildIdPath = join(cwd, ".next", "BUILD_ID");
    return readFileSync(buildIdPath, "utf8").trim();
  } catch {
    return "development";
  }
}

export function clientBootBuildId(): string | undefined {
  if (typeof process === "undefined") return undefined;
  const id = process.env.NEXT_PUBLIC_APP_BUILD_ID?.trim();
  return id && id !== "development" ? id : id;
}