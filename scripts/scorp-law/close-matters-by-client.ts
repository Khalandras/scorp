/**
 * Clôture affaires par noms client (contains, insensible à la casse).
 * Usage:
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/close-matters-by-client.ts Frost Rockwell
 */
import { MatterStatus, scorpDb } from "../../packages/db-scorp/src/index.ts";

const names = process.argv.slice(2);
if (names.length === 0) {
  console.error("Usage: close-matters-by-client.ts <fragment nom> ...");
  process.exit(1);
}

async function main() {
  const open = await scorpDb.matter.findMany({
    where: { status: MatterStatus.OPEN },
    include: { clientRecord: { select: { displayName: true } } },
  });

  for (const fragment of names) {
    const q = fragment.trim();
    const hits = open.filter((m) =>
      m.clientRecord?.displayName?.toLowerCase().includes(q.toLowerCase()),
    );
    if (hits.length === 0) {
      console.log(`Aucun OPEN pour "${q}"`);
      continue;
    }
    for (const m of hits) {
      await scorpDb.matter.update({
        where: { id: m.id },
        data: { status: MatterStatus.CLOSED },
      });
      console.log(`CLOSED ${m.number} | ${m.title} | ${m.clientRecord?.displayName}`);
    }
  }
}

main().finally(() => scorpDb.$disconnect());