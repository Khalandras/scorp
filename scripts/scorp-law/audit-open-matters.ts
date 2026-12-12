/**
 * Audit affaires ouvertes : origin, titre, fraîcheur, titre suggéré.
 * Usage:
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/audit-open-matters.ts
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/audit-open-matters.ts --all
 */
import { MatterStatus, scorpDb } from "../../packages/db-scorp/src/index.ts";
import { buildMatterTitle } from "../../apps/web-scorp/src/lib/matter/build-matter-title.ts";

const showAll = process.argv.includes("--all");

function titleFormatOk(title: string): boolean {
  return title.includes(" · ") && /\d{2}\/\d{2}\s*$/.test(title.trim());
}

async function suggestedTitle(matter: {
  id: string;
  origin: import("@khalandras/db-scorp").MatterOrigin;
  type: import("@khalandras/db-scorp").MatterType;
  procedureHint: string | null;
  factsAt: Date | null;
  openedAt: Date;
  clientRecord: { displayName: string } | null;
  pins: { legalArticle: { title: string } }[];
  reports: { title: string }[];
  commisPresences: { startedAt: Date }[];
}): Promise<string> {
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
  const matters = await scorpDb.matter.findMany({
    where: showAll ? undefined : { status: MatterStatus.OPEN },
    orderBy: { updatedAt: "desc" },
    include: {
      clientRecord: { select: { displayName: true } },
      pins: { include: { legalArticle: { select: { title: true } } } },
      reports: { orderBy: { createdAt: "asc" }, take: 1, select: { title: true } },
      commisPresences: { orderBy: { startedAt: "asc" }, take: 1, select: { startedAt: true } },
      _count: {
        select: {
          reports: true,
          charges: true,
          commisPresences: true,
          procedureActs: true,
          events: true,
        },
      },
    },
  });

  const byOrigin: Record<string, number> = {};
  for (const m of matters) {
    byOrigin[m.origin] = (byOrigin[m.origin] ?? 0) + 1;
  }
  console.log(showAll ? "Toutes affaires" : "OPEN seulement", ":", matters.length);
  console.log("Par origin:", byOrigin);
  console.log("");

  for (const m of matters) {
    const sug = await suggestedTitle(m);
    const fmt = titleFormatOk(m.title);
    const titleMatch = m.title.trim() === sug.trim();
    const staleDays = Math.floor((Date.now() - m.updatedAt.getTime()) / (86400 * 1000));
    const dataThin =
      m._count.reports === 0 && m._count.charges === 0 && m._count.procedureActs === 0;
    const commisGap =
      m.origin === "COMMIS_OFFICE" && m._count.commisPresences === 0 ? "sans présence" : "";

    const flags = [
      !fmt ? "titre fmt?" : null,
      !m.titleLocked && !titleMatch ? "titre≠auto" : null,
      m.titleLocked ? "locked" : null,
      dataThin ? "vide" : null,
      commisGap || null,
      staleDays > 14 ? `idle ${staleDays}j` : null,
    ]
      .filter(Boolean)
      .join(", ");

    console.log(`${m.number} | ${m.status} | ${m.origin}`);
    console.log(`  client: ${m.clientRecord?.displayName ?? "-"}`);
    console.log(`  titre:  ${m.title}`);
    if (!titleMatch) console.log(`  sugg:   ${sug}`);
    console.log(
      `  R=${m._count.reports} C=${m._count.charges} A=${m._count.procedureActs} P=${m._count.commisPresences} | maj ${m.updatedAt.toISOString().slice(0, 10)}${flags ? ` | ${flags}` : ""}`,
    );
    console.log(`  ${m.id}`);
    console.log("");
  }
}

main().finally(() => scorpDb.$disconnect());