/**
 * Rattache Cosmo WINCHESTER + Wade MERCER au braquage Pacific 01/12 (avec Flint 1819).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/link-pacific-coaccused.ts
 */
import {
  MatterChargeProsecutionStatus,
  MatterStatus,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { analyzePoliceReportV1 } from "../../apps/web-scorp/src/lib/legal/report-analyzer-v1.ts";
import { loadCorporaRegistry, repoRootDir } from "./load-corpora-registry.ts";

const FLINT = "SCORP-2026-1819";
const COSMO = "SCORP-2026-5709";
const MERCER = "SCORP-2026-6248";
const FACTS_AT = new Date("2026-12-01T22:41:00.000Z");
const CHARGE_NOTE = "Chef provisoire · affaire Pacific 01/12 · RA individuel / gdoc à compléter.";

const GDOC_EMPTY = `⚠ RECENSEMENT OBLIGATOIRE !

* Détaillé, expliquant chaque chef d'inculpation retenu — 7 lignes minimum.
* Numéro de série = initiale du MEC / JOUR / MOIS / ANNÉE / 1, 2, 3…

(Contenu non saisi dans le gdoc partagé au moment de l'import.)`;

const PACIFIC_EPISODE = `Épisode commun · Braquage Pacific Bank · 01/12/2026

Appel 22h41 braquage Pacific Bank. Poursuite de quatre individus masqués à bord d'un Sultan noir.

Co-accusés cabinet (Sultan, quatre passagers) : Jessy FLINT (${FLINT}, RA RAP-2024-0064), Cosmo WINCHESTER (${COSMO}), Wade MERCER (${MERCER}), Noah LINDHOLM (4e passager, pas de bracelet).

Flint : interpellation 23h50 après obstruction (bétonnière) sur Rancho.

Mercer : bracelet électronique (décembre 2026). Cosmo et Noah : pas de bracelet (info RP cabinet). Auditions commis Cosmo 08/12, Mercer 09/12.

Épisode connexe (RP) : un cinquième individu aurait été interpellé la même nuitée après avoir sorti une arme devant un concessionnaire. Nom inconnu · pas de dossier S·CORP · lien exact avec le braquage Pacific à confirmer (même équipe ou file parallèle).

Réf. gdocs LSPD : Cosmo (18xyANc9…), Wade Mercer (1jCFQZ55…) — modèle recensement seul, pas de chefs détaillés.`;

type SevenInfraction = {
  id: string;
  article: string;
  label: string;
  category: string;
  fineBase: number;
  custodyMinutesBase: number;
};

function loadInfraction(id: string, corpusKey: string): SevenInfraction | null {
  const root = path.join(repoRootDir(), "content/scorp-law/sentence-seven", corpusKey);
  const list = JSON.parse(readFileSync(path.join(root, "infractions.json"), "utf8")) as SevenInfraction[];
  return list.find((i) => i.id === id) ?? null;
}

async function staffId() {
  const u = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
  });
  if (!u) throw new Error("staff introuvable");
  return u.id;
}

async function ensureReport(
  matterId: string,
  title: string,
  rawText: string,
  reportedAt: Date,
  authorId: string,
) {
  const exists = await scorpDb.policeReport.findFirst({
    where: { matterId, title },
    select: { id: true },
  });
  if (exists) return;
  const report = await scorpDb.policeReport.create({
    data: {
      matterId,
      title,
      rawText,
      unit: "LSPD",
      author: "S·CORP import",
      place: "Pacific Bank / Rancho",
      reportedAt,
      createdById: authorId,
    },
  });
  const structured = analyzePoliceReportV1(rawText);
  await scorpDb.reportAnalysis.create({
    data: { reportId: report.id, structured: structured as object, published: false },
  });
}

async function ensureCharge(matterId: string, corpusKey: string, infractionId: string, trialNotes: string) {
  const dup = await scorpDb.matterCharge.findFirst({
    where: { matterId, infractionId },
  });
  if (dup) return;
  const inf = loadInfraction(infractionId, corpusKey);
  if (!inf) return;
  const order = await scorpDb.matterCharge.count({ where: { matterId } });
  await scorpDb.matterCharge.create({
    data: {
      matterId,
      sortOrder: order,
      corpusKey,
      infractionId: inf.id,
      infractionCode: inf.article,
      label: inf.label,
      category: inf.category,
      baseFine: inf.fineBase,
      baseJailMinutes: inf.custodyMinutesBase,
      qty: 1,
      prosecutionStatus: MatterChargeProsecutionStatus.ARRESTED,
      trialNotes,
    },
  });
}

async function pinNote(matterId: string, authorUserId: string, content: string, prefix: string) {
  const has = await scorpDb.matterInternalNote.findFirst({
    where: { matterId, content: { startsWith: prefix } },
  });
  if (has) {
    await scorpDb.matterInternalNote.update({
      where: { id: has.id },
      data: { content },
    });
    return;
  }
  await scorpDb.matterInternalNote.create({
    data: { matterId, authorUserId, content, pinned: true },
  });
}

async function main() {
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;
  const userId = await staffId();

  const targets: { number: string; title: string; procedureHint: string; gdocTitle: string }[] = [
    {
      number: COSMO,
      title: "Pacific Bank · Cosmo WINCHESTER · 01/12",
      procedureHint:
        "Pacific 01/12 · 4 passagers Sultan. Pas de bracelet. Co-accusés Flint, Mercer, Noah LINDHOLM (4e, sans bracelet). Audition commis 08/12 MRPD. Gdoc LSPD vide.",
      gdocTitle: "gdoc LSPD · Cosmo WINCHESTER · Pacific",
    },
    {
      number: MERCER,
      title: "Pacific Bank · Wade MERCER · 01/12",
      procedureHint:
        "Bracelet électronique (contrôle avant jugement). Pacific 01/12. Co-accusés Flint, Cosmo (sans bracelet), Noah LINDHOLM (4e, sans bracelet). Audition 09/12. Gdoc vide.",
      gdocTitle: "gdoc LSPD · Wade MERCER · Pacific",
    },
  ];

  for (const t of targets) {
    const m = await scorpDb.matter.findUnique({ where: { number: t.number }, select: { id: true } });
    if (!m) {
      console.warn("SKIP", t.number);
      continue;
    }
    await scorpDb.matter.update({
      where: { id: m.id },
      data: {
        title: t.title,
        titleLocked: true,
        factsAt: FACTS_AT,
        procedureHint: t.procedureHint,
        status: MatterStatus.OPEN,
      },
    });
    await ensureReport(m.id, t.gdocTitle, GDOC_EMPTY + "\n\n" + PACIFIC_EPISODE, FACTS_AT, userId);
    await ensureReport(m.id, "Pacific · épisode commun · 01/12", PACIFIC_EPISODE, FACTS_AT, userId);
    await ensureCharge(
      m.id,
      corpusKey,
      "ART403",
      "Braquage · aggravante Pacific Bank (403 Cir.Agg.) à confirmer au procès. " + CHARGE_NOTE,
    );
    await pinNote(
      m.id,
      userId,
      `Pacific Bank · épisode 01/12 · Sultan : Flint, Cosmo, Mercer, Noah LINDHOLM (4e, pas de bracelet). Cosmo sans bracelet. 5e concessionnaire : inconnu, hors portail.`,
      "Pacific Bank · épisode 01/12",
    );
    console.log("OK", t.number, t.title);
  }

  const flint = await scorpDb.matter.findUnique({ where: { number: FLINT }, select: { id: true } });
  if (flint) {
    await scorpDb.matter.update({
      where: { id: flint.id },
      data: {
        title: "Pacific Bank · Jessy FLINT · 01/12",
        factsAt: FACTS_AT,
        procedureHint:
          "GAV 09/12 portail. RA Pacific 01/12 (bétonnière). Co-accusés : Cosmo, Mercer (bracelet), Noah LINDHOLM (4e, sans bracelet). Cosmo sans bracelet.",
      },
    });
    await pinNote(
      flint.id,
      userId,
      `Pacific Bank · 01/12 · ${COSMO}, ${MERCER}, Noah LINDHOLM (4e). Bracelet : Mercer seul. 5e concessionnaire inconnu. ${FLINT} clos, RA référence.`,
      "Pacific Bank · épisode 01/12",
    );
    console.log("OK", FLINT, "titre + factsAt + note");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());