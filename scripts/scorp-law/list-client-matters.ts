/**
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/list-client-matters.ts [search]
 */
import { scorpDb } from "../../packages/db-scorp/src/index.ts";

const q = process.argv[2]?.trim() || "Mercer";

async function main() {
  const clients = await scorpDb.clientRecord.findMany({
    where: { displayName: { contains: q, mode: "insensitive" } },
    include: {
      matters: {
        orderBy: { createdAt: "asc" },
        include: {
          _count: {
            select: {
              reports: true,
              charges: true,
              procedureActs: true,
              events: true,
              internalNotes: true,
            },
          },
        },
      },
    },
  });
  if (clients.length === 0) {
    console.log(`Aucun client pour "${q}"`);
    return;
  }
  for (const c of clients) {
    console.log(`\n=== ${c.displayName} (${c.id}) ===`);
    for (const m of c.matters) {
      console.log(
        `  ${m.number} | ${m.status} | ${m.title}\n    opened ${m.openedAt.toISOString()} | R=${m._count.reports} C=${m._count.charges} A=${m._count.procedureActs} E=${m._count.events} N=${m._count.internalNotes}\n    ${m.id}`,
      );
    }
  }
}

main().finally(() => scorpDb.$disconnect());