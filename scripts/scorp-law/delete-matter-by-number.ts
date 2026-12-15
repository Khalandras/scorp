/**
 * Suppression définitive d'une affaire (cascade Prisma).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/delete-matter-by-number.ts SCORP-2026-1864
 */
import { scorpDb } from "../../packages/db-scorp/src/index.ts";

const number = process.argv[2]?.trim();
if (!number) {
  console.error("Usage: delete-matter-by-number.ts <SCORP-YYYY-NNNN>");
  process.exit(1);
}

async function main() {
  const matter = await scorpDb.matter.findUnique({
    where: { number },
    include: {
      clientRecord: { select: { displayName: true } },
      _count: {
        select: { reports: true, charges: true, procedureActs: true },
      },
    },
  });
  if (!matter) {
    console.error(`Introuvable: ${number}`);
    process.exit(1);
  }
  console.log(
    `Suppression: ${matter.number} — ${matter.title} (client: ${matter.clientRecord?.displayName ?? "?"})`,
  );
  console.log(
    `  reports=${matter._count.reports} charges=${matter._count.charges} acts=${matter._count.procedureActs}`,
  );
  await scorpDb.matter.delete({ where: { id: matter.id } });
  console.log("OK supprimé.");
}

main().finally(() => scorpDb.$disconnect());