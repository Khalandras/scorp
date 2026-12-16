import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const WEB_ROOT = path.join(import.meta.dirname, "..");
const CODE_DIR = path.join(WEB_ROOT, "src/components/portal/code");
const SEARCH_PANEL = path.join(WEB_ROOT, "src/components/portal/CodeSearchPanel.tsx");

function listClientFiles(): string[] {
  const files = fs.readdirSync(CODE_DIR).filter((f) => f.endsWith(".tsx"));
  return [...files.map((f) => path.join(CODE_DIR, f)), SEARCH_PANEL];
}

function isUseClientFile(content: string): boolean {
  return /^["']use client["'];?\s*$/m.test(content.split("\n").slice(0, 3).join("\n"));
}

function valueImportSources(content: string): string[] {
  const sources: string[] = [];
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("import ")) continue;
    if (trimmed.startsWith("import type ")) continue;
    const fromMatch = /from\s+["']([^"']+)["']/.exec(trimmed);
    if (fromMatch) sources.push(fromMatch[1]!);
    const sideEffect = /^import\s+["']([^"']+)["']/.exec(trimmed);
    if (sideEffect) sources.push(sideEffect[1]!);
  }
  return sources;
}

function isForbiddenValueImport(spec: string): string | null {
  if (spec.startsWith("node:")) return "import node: dans un client";
  if (spec === "@khalandras/db-scorp" || spec.startsWith("@khalandras/db-scorp/")) {
    return "import Prisma côté client";
  }
  if (spec.includes("legal-search") && !spec.includes("legal-search-highlight")) {
    return "legal-search serveur (utiliser legal-search-highlight)";
  }
  if (
    spec.includes("legal-article-infraction") &&
    !spec.includes("legal-article-infraction-banner")
  ) {
    return "legal-article-infraction serveur (utiliser -banner)";
  }
  if (spec.includes("legal-chapter-tree")) return "legal-chapter-tree serveur (import type seulement)";
  if (spec.includes("load-corpus")) return "load-corpus côté client";
  return null;
}

describe("portal code client boundaries", () => {
  it("pas d'import serveur dans les composants client bibliothèque code", () => {
    const violations: string[] = [];
    for (const filePath of listClientFiles()) {
      const content = fs.readFileSync(filePath, "utf8");
      if (!isUseClientFile(content)) continue;
      const rel = path.relative(WEB_ROOT, filePath);
      for (const spec of valueImportSources(content)) {
        const reason = isForbiddenValueImport(spec);
        if (reason) violations.push(`${rel}: ${spec} (${reason})`);
      }
    }
    assert.equal(violations.length, 0, violations.join("\n"));
  });
});