/**
 * Garde OPEN uniquement le portefeuille commis courant (Pacific ×3 + Kiri bij ×2).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/align-open-portfolio-bordereau.ts
 *        npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/align-open-portfolio-bordereau.ts --dry-run
 */
import { MatterStatus, scorpDb } from "../../packages/db-scorp/src/index.ts";

const KEEP_OPEN = new Set([
  "SCORP-2026-5709", // Cosmo Pacific
  "SCORP-2026-6248", // Mercer Pacific
  "SCORP-2026-7114", // Noah Pacific
  "SCORP-2026-4343", // Kiri Rockford MHD 05/12
  "SCORP-2026-3370", // Kiri bij poursuite 09/12
]);

const dryRun = process.argv.includes("--dry-run");

async function main() {
  const open = await scorpDb.matter.findMany({
    where: { status: MatterStatus.OPEN },
    select: { id: true, number: true, title: true, clientRecord: { select: { displayName: true } } },
    orderBy: { number: "asc" },
  });

  const toClose = open.filter((m) => !KEEP_OPEN.has(m.number));
  const missing = [...KEEP_OPEN].filter((n) => !open.some((m) => m.number === n));

  console.log(dryRun ? "DRY-RUN" : "ALIGN", `OPEN actuels: ${open.length}`);
  console.log("À conserver:", [...KEEP_OPEN].sort().join(", "));
  if (missing.length) console.warn("Manquants ou pas OPEN:", missing.join(", "));

  for (const m of open) {
    if (KEEP_OPEN.has(m.number)) {
      console.log(`KEEP ${m.number} | ${m.clientRecord?.displayName}`);
      continue;
    }
    console.log(`${dryRun ? "WOULD CLOSE" : "CLOSED"} ${m.number} | ${m.title} | ${m.clientRecord?.displayName}`);
    if (!dryRun) {
      await scorpDb.matter.update({
        where: { id: m.id },
        data: { status: MatterStatus.CLOSED },
      });
    }
  }

  if (!dryRun) {
    const left = await scorpDb.matter.count({ where: { status: MatterStatus.OPEN } });
    console.log(`OPEN restants: ${left}`);
  } else {
    console.log(`Clôtures prévues: ${toClose.length}`);
  }
}

main().finally(() => scorpDb.$disconnect());