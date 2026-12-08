/**
 * Corpus Seven WL (export Google Sheet) → generated/*.articles.json pour seed portail.
 * Usage : npx tsx scripts/scorp-law/parse-seven-legal.ts [--corpus seven-wl-legacy]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseCorpusFromSourceDir } from "../../apps/web-scorp/src/lib/legal/seven-wl-parse.ts";
import { loadCorporaRegistry, repoRootDir, resolveSourceDir } from "./load-corpora-registry.ts";

function main() {
  const reg = loadCorporaRegistry();
  const only = process.argv.find((a, i) => process.argv[i - 1] === "--corpus");
  const targets = only
    ? reg.corpora.filter((c) => c.corpusKey === only)
    : reg.corpora;

  if (only && targets.length === 0) {
    console.error(`Corpus inconnu: ${only}`);
    process.exit(1);
  }

  const generatedDir = path.join(repoRootDir(), "content/scorp-law/legal/generated");
  mkdirSync(generatedDir, { recursive: true });

  const merged: ReturnType<typeof parseCorpusFromSourceDir>["articles"] = [];

  for (const entry of targets) {
    const sourceDir = resolveSourceDir(entry.corpusKey);
    const { articles, byWorkKey } = parseCorpusFromSourceDir(sourceDir, entry.corpusKey);
    const outPath = path.join(generatedDir, `${entry.corpusKey}.articles.json`);
    writeFileSync(outPath, JSON.stringify(articles, null, 2) + "\n");
    writeFileSync(
      path.join(generatedDir, `${entry.corpusKey}.parse-report.json`),
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          corpusKey: entry.corpusKey,
          sourceDir: entry.sourceDir,
          total: articles.length,
          byWorkKey,
        },
        null,
        2,
      ) + "\n",
    );
    console.log(`Parse ${entry.corpusKey} OK:`, byWorkKey, "total", articles.length);
    merged.push(...articles);
  }

  if (!only || targets.length === reg.corpora.length) {
    const legacyPath = path.join(repoRootDir(), "content/scorp-law/legal/seven-wl/articles.json");
    writeFileSync(legacyPath, JSON.stringify(merged, null, 2) + "\n");
    writeFileSync(
      path.join(repoRootDir(), "content/scorp-law/legal/seven-wl/parse-report.json"),
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          source: "merged corpora",
          total: merged.length,
        },
        null,
        2,
      ) + "\n",
    );
  }
}

main();