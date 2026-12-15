/**
 * Renomme les affaires ouvertes selon buildMatterTitle (sauf titre verrouillé).
 * Verrouille les titres commis Kiri (bijouterie) déjà posés à la main.
 *
 * Usage:
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/cleanup-open-matter-titles.ts --dry-run
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/cleanup-open-matter-titles.ts
 */
import { MatterStatus, scorpDb } from "../../packages/db-scorp/src/index.ts";
import { buildMatterTitle } from "../../apps/web-scorp/src/lib/matter/build-matter-title.ts";

const dryRun = process.argv.includes("--dry-run");

const KIRI_LOCK_NUMBERS = ["SCORP-2026-4343", "SCORP-2026-3370"] as const;

async function computeAutoTitle(matterId: string): Promise<string | null> {
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: {
      titleLocked: true,
      origin: true,
      type: true,
      procedureHint: true,
      factsAt: true,
      openedAt: true,
      clientRecord: { select: { displayName: true } },
      pins: { include: { legalArticle: { select: { title: true } } } },
      reports: { orderBy: { createdAt: "asc" }, take: 1, select: { title: true } },
      commisPresences: { orderBy: { startedAt: "asc" }, take: 1, select: { startedAt: true } },
    },
  });
  if (!matter || matter.titleLocked) return null;
  return buildMatterTitle({
    origin: matter.origin,
    type: matter.type,
    clientName: matter.clientRecord?.displayName ?? null,
    procedureHint: matter.procedureHint,
    pinLabels: matter.pins.map((p) => p.legalArticle.title),
    reportTitle: matter.reports[0]?.title ?? null,
    factsAt: matter.factsAt,
    openedAt: matter.openedAt,
    firstPresenceAt: matter.commisPresences[0]?.startedAt ?? null,
  });
}

async function main() {
  const open = await scorpDb.matter.findMany({
    where: { status: MatterStatus.OPEN },
    select: { id: true, number: true, title: true, titleLocked: true, origin: true },
    orderBy: { number: "asc" },
  });

  for (const num of KIRI_LOCK_NUMBERS) {
    const m = open.find((x) => x.number === num);
    if (!m) continue;
    if (m.titleLocked) {
      console.log(`${num}: déjà verrouillé`);
      continue;
    }
    console.log(`${num}: verrouiller titre « ${m.title} »`);
    if (!dryRun) {
      await scorpDb.matter.update({
        where: { id: m.id },
        data: { titleLocked: true },
      });
    }
  }

  for (const m of open) {
    if (KIRI_LOCK_NUMBERS.includes(m.number as (typeof KIRI_LOCK_NUMBERS)[number])) {
      continue;
    }
    if (m.titleLocked) {
      console.log(`${m.number}: skip (locked)`);
      continue;
    }
    const before = m.title;
    const after = await computeAutoTitle(m.id);
    if (!after) {
      console.log(`${m.number}: skip`);
      continue;
    }
    if (before.trim() !== after.trim()) {
      console.log(`${m.number}:\n  - ${before}\n  + ${after}`);
      if (!dryRun) {
        await scorpDb.matter.update({ where: { id: m.id }, data: { title: after } });
      }
    } else {
      console.log(`${m.number}: inchangé`);
    }
  }

  const closed = await scorpDb.matter.findFirst({
    where: { status: MatterStatus.CLOSED, title: { contains: "/2026" } },
    select: { id: true, number: true, title: true, titleLocked: true },
  });
  if (closed && !closed.titleLocked) {
    const after = await computeAutoTitle(closed.id);
    if (after) {
      console.log(`Clôturé ${closed.number}:\n  - ${closed.title}\n  + ${after}`);
      if (!dryRun) {
        await scorpDb.matter.update({ where: { id: closed.id }, data: { title: after } });
      }
    }
  }
}

main().finally(() => scorpDb.$disconnect());