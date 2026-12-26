/**
 * Lopez + Dudley · ATM 15/12 · clos plea ART301 MIN 2 (300 $ · 2 min) · 403 rayé.
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-atm-lopez-dudley-plea-close-dec2026.ts
 */
import {
  MatterChargeProsecutionStatus,
  MatterChargeStrategy,
  MatterEventType,
  MatterStatus,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { loadCorporaRegistry, repoRootDir } from "./load-corpora-registry.ts";
import {
  matterCommisLawyerIds,
  PLEA_CLOSED_BILLING,
  upsertCommisPresencesForMatter,
} from "./lib/seed-commis-presence.ts";

const PLEA_FINE = 300;
const PLEA_MINUTES = 2;
const PROC_HINT =
  "Clos · plea MIN 2 · Art. 301 seul (300 $ · 2 min) · Art. 403 braquage ATM abandonné. RAP-0074 / 0075.";

type SevenInfraction = {
  id: string;
  article: string;
  label: string;
  category: string;
  fineBase: number;
  custodyMinutesBase: number;
};

type CloseSpec = {
  title: string;
  presenceAt: Date;
  reportSuiteTitle: string;
  raSuite: string;
  procedureExtra: string;
  pleaEventNote: string;
};

const SUITE_LOPEZ = `RAPPORT D'ARRESTATION · RAP-2026-0074 · suite · clôture

Accord DOJ / plaidé coupable requalifié.
Abandon de toute qualification de braquage (Art. 403 et agg. distributeur ATM).

Chef retenu : Art. 301 refus d'obtempérer · palier MIN 2 · qty 1.
Amende : ${PLEA_FINE} $ · Détention : ${PLEA_MINUTES} min.
Avocat présent en comparution.

Faits admis (limités) : sommation légale des agents après l'appel secteur ATM ; fuite à pied vers le parking rouge le 15/12/2026 vers 00h15 ; interpellation d'Ernestio LOPEZ.
Pas d'admission de braquage ni de participation au vol à l'ATM.`;

const SUITE_DUDLEY = `RAPPORT D'ARRESTATION · RAP-2026-0075 · suite · clôture

Accord DOJ / plaidé coupable requalifié.
Abandon de toute qualification de braquage (Art. 403 et agg. distributeur ATM).

Chef retenu : Art. 301 refus d'obtempérer · palier MIN 2 · qty 1.
Amende : ${PLEA_FINE} $ · Détention : ${PLEA_MINUTES} min.
Avocat présent (demande au poste 00h22 · comparution plea).

Faits admis (limités) : non-respect de l'ordre d'arrêt après intervention LSPD le 15/12/2026 vers 00h15 (parking rouge).
Pas d'admission de braquage ATM.`;

const SPECS: CloseSpec[] = [
  {
    title: "Braquage ATM · Ernestio LOPEZ · 15/12",
    presenceAt: new Date("2026-12-15T00:30:00.000Z"),
    reportSuiteTitle: "RAP-2026-0074 · suite · plea",
    raSuite: SUITE_LOPEZ,
    procedureExtra: "Miranda 00h22 · droits non exercés au poste · silence conservé jusqu'au plea.",
    pleaEventNote: `403 rayé. 301 MIN 2 : ${PLEA_FINE} $ · ${PLEA_MINUTES} min.`,
  },
  {
    title: "Braquage ATM · Percy DUDLEY · 15/12",
    presenceAt: new Date("2026-12-15T00:45:00.000Z"),
    reportSuiteTitle: "RAP-2026-0075 · suite · plea",
    raSuite: SUITE_DUDLEY,
    procedureExtra: "Avocat demandé 00h22. GAV courte (~7 min cellule au RA).",
    pleaEventNote: `403 rayé. 301 MIN 2 : ${PLEA_FINE} $ · ${PLEA_MINUTES} min.`,
  },
];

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
  if (!u) throw new Error("staff manquant");
  return u.id;
}

async function ensureSuiteReport(
  matterId: string,
  title: string,
  rawText: string,
  userId: string,
) {
  const exists = await scorpDb.policeReport.findFirst({
    where: { matterId, title },
    select: { id: true },
  });
  const at = new Date("2026-12-14T23:55:00.000Z");
  if (exists) {
    await scorpDb.policeReport.update({
      where: { id: exists.id },
      data: { rawText, reportedAt: at },
    });
    return;
  }
  await scorpDb.policeReport.create({
    data: {
      matterId,
      title,
      rawText,
      unit: "DOJ / Cabinet",
      author: "Accord plea",
      place: "Mission Row",
      reportedAt: at,
      createdById: userId,
    },
  });
}

async function main() {
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;
  const userId = await staffId();

  for (const spec of SPECS) {
    const matter = await scorpDb.matter.findFirst({
      where: { title: spec.title },
      select: { id: true, number: true, procedureHint: true },
    });
    if (!matter) {
      console.error("MANQUANT", spec.title);
      continue;
    }

    await scorpDb.matter.update({
      where: { id: matter.id },
      data: {
        status: MatterStatus.CLOSED,
        procedureHint: `${PROC_HINT} ${spec.procedureExtra}`,
      },
    });

    await ensureSuiteReport(matter.id, spec.reportSuiteTitle, spec.raSuite, userId);

    await scorpDb.matterCharge.deleteMany({ where: { matterId: matter.id } });

    const defs = [
      {
        id: "ART301",
        status: MatterChargeProsecutionStatus.MAINTAINED,
        strategy: MatterChargeStrategy.PLEA,
        retained: true,
        pleaNotes: `Plea MIN 2 : ${PLEA_FINE} $ · ${PLEA_MINUTES} min · avocat présent.`,
        trialNotes: "Fuite après sommation · parking rouge 15/12 · chef unique retenu.",
      },
      {
        id: "ART403",
        status: MatterChargeProsecutionStatus.DROPPED,
        strategy: MatterChargeStrategy.PLEA,
        retained: false,
        pleaNotes: "Braquage ATM abandonné dans le cadre du plea.",
        trialNotes: "Chef au RA initial · non retenu à la clôture.",
      },
    ];

    let sortOrder = 0;
    for (const d of defs) {
      const inf = loadInfraction(d.id, corpusKey);
      if (!inf) continue;
      await scorpDb.matterCharge.create({
        data: {
          matterId: matter.id,
          sortOrder: sortOrder++,
          corpusKey,
          infractionId: inf.id,
          infractionCode: inf.article,
          label: inf.label,
          category: inf.category,
          baseFine: inf.fineBase,
          baseJailMinutes: inf.custodyMinutesBase,
          qty: 1,
          prosecutionStatus: d.status,
          strategy: d.strategy,
          retained: d.retained,
          pleaNotes: d.pleaNotes,
          trialNotes: d.trialNotes,
          arrested: true,
        },
      });
    }

    const eventLabel = "Plea 301 MIN 2 · clôture";
    const hasEvent = await scorpDb.matterEvent.findFirst({
      where: { matterId: matter.id, label: eventLabel },
    });
    if (!hasEvent) {
      await scorpDb.matterEvent.create({
        data: {
          matterId: matter.id,
          occurredAt: new Date("2026-12-15T00:00:00.000Z"),
          eventType: MatterEventType.PLEA_NEGOTIATION,
          label: eventLabel,
          description: spec.pleaEventNote,
          createdById: userId,
        },
      });
    }

    const note = `Clôture plea ${PLEA_FINE} $ / ${PLEA_MINUTES} min (301 MIN 2). Pas de 403.`;
    const hasNote = await scorpDb.matterInternalNote.findFirst({
      where: { matterId: matter.id, content: { contains: "Clôture plea" } },
    });
    if (!hasNote) {
      await scorpDb.matterInternalNote.create({
        data: {
          matterId: matter.id,
          authorUserId: userId,
          content: note,
          pinned: false,
        },
      });
    }

    const lawyers = await matterCommisLawyerIds(matter.id);
    await upsertCommisPresencesForMatter({
      matterId: matter.id,
      startedAt: spec.presenceAt,
      createdByUserId: userId,
      leadLawyerUserId: lawyers.leadLawyerUserId,
      associateLawyerUserId: lawyers.associateLawyerUserId,
      notes: `Plea 301 MIN 2 · ${spec.title}`,
      billing: PLEA_CLOSED_BILLING,
    });

    console.log(`OK ${matter.number} · ${spec.title} · CLOSED`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());