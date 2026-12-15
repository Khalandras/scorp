/**
 * Import gdoc Alexis JOHNSON (Paleto 06/12) sur SCORP-2026-6668.
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-alexis-johnson-gdoc.ts
 */
import { scorpDb } from "../../packages/db-scorp/src/index.ts";
import { analyzePoliceReportV1 } from "../../apps/web-scorp/src/lib/legal/report-analyzer-v1.ts";

const MATTER = "SCORP-2026-6668";
const GDOC_ID = "181dJo4dUhilyTLO-VJ1Snv_89-rMFj5HftE6w98Jk9k";
const GDOC_URL = `https://docs.google.com/document/d/${GDOC_ID}/edit`;
const REPORT_TITLE = "gdoc LSPD · Alexis JOHNSON · Paleto · 06/12";
const MIKE_MATTER = "SCORP-2026-6402";

const RAW = `DOSSIER LSPD · Alexis JOHNSON (titre gdoc : « Alexis Johson »)
Source : ${GDOC_URL}
ID : ${GDOC_ID}

⚠ RECENSEMENT OBLIGATOIRE !

* Détaillé, expliquant chaque chef d'inculpation retenu — 7 lignes minimum.
* Numéro de série = initiale du MEC / JOUR / MOIS / ANNÉE / 1, 2, 3…

(Contenu non saisi dans le gdoc au moment de l'import · ${new Date().toISOString().slice(0, 10)}.)

Lien cabinet : frère Mike JOHNSON (${MIKE_MATTER}, RA RAP-2024-0060). Bracelet électronique (info RP).`;

async function staffId() {
  const u = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
  });
  if (!u) throw new Error("staff manquant");
  return u.id;
}

async function main() {
  const userId = await staffId();
  const matter = await scorpDb.matter.findUnique({
    where: { number: MATTER },
    select: { id: true, procedureHint: true },
  });
  if (!matter) throw new Error("matter introuvable");

  const reportedAt = new Date("2026-12-06T23:30:00.000Z");

  let report = await scorpDb.policeReport.findFirst({
    where: { matterId: matter.id, title: REPORT_TITLE },
  });
  if (report) {
    await scorpDb.policeReport.update({
      where: { id: report.id },
      data: {
        rawText: RAW,
        author: "LSPD · gdoc",
        place: "Paleto · 06/12",
        reportedAt,
      },
    });
  } else {
    report = await scorpDb.policeReport.create({
      data: {
        matterId: matter.id,
        title: REPORT_TITLE,
        rawText: RAW,
        author: "LSPD · gdoc",
        place: "Paleto · 06/12",
        reportedAt,
        createdById: userId,
      },
    });
    const structured = analyzePoliceReportV1(RAW);
    await scorpDb.reportAnalysis.create({
      data: { reportId: report.id, structured: structured as object, published: false },
    });
  }

  const hint =
    "Bracelet électronique. Même soirée que Mike (6402). Gdoc LSPD importé · modèle recensement seul, chefs non détaillés. Confirmation DOJ en attente.";
  if (matter.procedureHint !== hint) {
    await scorpDb.matter.update({
      where: { id: matter.id },
      data: { procedureHint: hint },
    });
  }

  const noteBody = `Gdoc RA Alexis : ${GDOC_URL}\nRe-synchroniser quand le LSPD aura rempli les 7 lignes par chef.`;
  const existingNote = await scorpDb.matterInternalNote.findFirst({
    where: { matterId: matter.id, content: { contains: GDOC_ID } },
  });
  if (!existingNote) {
    await scorpDb.matterInternalNote.create({
      data: {
        matterId: matter.id,
        authorUserId: userId,
        content: noteBody,
        pinned: true,
      },
    });
  }

  console.log(`OK ${MATTER} · ${REPORT_TITLE}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());