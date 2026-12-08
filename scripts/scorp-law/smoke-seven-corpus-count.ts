/** Compteurs LegalArticle pour smoke-seven-corpus.sh (stdout: total, penal, puis une ligne par corpus). */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scorpDb } from "@khalandras/db-scorp";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function expectedFromGenerated(): number {
  const generatedDir = path.join(REPO, "content/scorp-law/legal/generated");
  const keys = ["seven-wl-legacy.articles.json", "seven-wl-thomas.articles.json"];
  let sum = 0;
  for (const name of keys) {
    const p = path.join(generatedDir, name);
    const list = JSON.parse(readFileSync(p, "utf8")) as unknown[];
    sum += list.length;
  }
  return sum;
}

async function main(): Promise<void> {
  const expected = expectedFromGenerated();
  const total = await scorpDb.legalArticle.count();
  const penal = await scorpDb.legalArticle.count({
    where: { workKey: "seven-code-penal-crimes-et-peines" },
  });
  const groups = await scorpDb.legalArticle.groupBy({
    by: ["corpusKey"],
    _count: { _all: true },
  });

  console.log(total);
  console.log(penal);
  console.log(expected);

  for (const g of groups.sort((a, b) => a.corpusKey.localeCompare(b.corpusKey))) {
    console.log(`${g.corpusKey}\t${g._count._all}`);
  }

  await scorpDb.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});