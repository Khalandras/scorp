/** Compteurs LegalArticle pour smoke-seven-corpus.sh (stdout: total puis penal sur 2 lignes). */
import { scorpDb } from "@khalandras/db-scorp";

async function main(): Promise<void> {
  const total = await scorpDb.legalArticle.count();
  const penal = await scorpDb.legalArticle.count({
    where: { workKey: "seven-code-penal-crimes-et-peines" },
  });
  console.log(total);
  console.log(penal);
  await scorpDb.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});