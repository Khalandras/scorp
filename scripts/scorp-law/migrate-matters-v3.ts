/**
 * Migration affaires v3 : refs SCORP, noms clients, eventType, commis MRPD.
 * Usage:
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/migrate-matters-v3.ts --dry-run
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/migrate-matters-v3.ts
 */
import fs from "node:fs";
import path from "node:path";
import { MatterEventType, scorpDb } from "../../packages/db-scorp/src/index.ts";
import { formatPersonName } from "../../apps/web-scorp/src/lib/client-record.ts";
import {
  inferEventTypeFromLegacyLabel,
  matterEventLabel,
} from "../../apps/web-scorp/src/lib/matter/matter-event-types.ts";
import { randomMatterNumber } from "../../apps/web-scorp/src/lib/matter/allocate-matter-number.ts";
import { COMMIS_DEFAULT_LOCATION } from "../../apps/web-scorp/src/lib/commis/commis-defaults.ts";
import { refreshMatterTitleIfAuto } from "../../apps/web-scorp/src/lib/matter/refresh-matter-title.ts";

const dryRun = process.argv.includes("--dry-run");
const rebuildTitles = process.argv.includes("--rebuild-titles");

async function uniqueNumber(year: number, used: Set<string>): Promise<string> {
  for (let i = 0; i < 80; i++) {
    const n = randomMatterNumber(year);
    if (!used.has(n)) {
      used.add(n);
      return n;
    }
  }
  throw new Error("number_exhausted");
}

async function main() {
  const used = new Set<string>();
  const matters = await scorpDb.matter.findMany({ orderBy: { openedAt: "asc" } });
  const csvLines = ["matterId,oldNumber,newNumber,title,openedAt"];

  for (const m of matters) {
    const year = m.openedAt.getFullYear();
    const newNumber = await uniqueNumber(year, used);
    csvLines.push(
      [m.id, m.number, newNumber, JSON.stringify(m.title), m.openedAt.toISOString()].join(","),
    );
    if (!dryRun) {
      await scorpDb.matter.update({ where: { id: m.id }, data: { number: newNumber } });
    }
  }

  const clients = await scorpDb.clientRecord.findMany();
  for (const c of clients) {
    const formatted = formatPersonName(c.displayName);
    if (formatted !== c.displayName && !dryRun) {
      await scorpDb.clientRecord.update({ where: { id: c.id }, data: { displayName: formatted } });
    }
  }

  const events = await scorpDb.matterEvent.findMany();
  for (const ev of events) {
    const eventType = inferEventTypeFromLegacyLabel(ev.label);
    const label =
      eventType === "OTHER" ? ev.label : matterEventLabel(eventType as MatterEventType);
    if (!dryRun) {
      await scorpDb.matterEvent.update({
        where: { id: ev.id },
        data: { eventType, label },
      });
    }
  }

  if (!dryRun) {
    await scorpDb.commisPresence.updateMany({
      data: { location: COMMIS_DEFAULT_LOCATION, unitOrAgency: null },
    });
  }

  if (rebuildTitles && !dryRun) {
    for (const m of matters) {
      await refreshMatterTitleIfAuto(m.id);
    }
  }

  const out = path.join(process.cwd(), `matter-ref-map-${new Date().toISOString().slice(0, 10)}.csv`);
  fs.writeFileSync(out, csvLines.join("\n"), "utf8");
  console.log(`migrate-matters-v3 ${dryRun ? "(dry-run)" : "OK"} · ${matters.length} dossiers · csv ${out}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());
