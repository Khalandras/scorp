/**
 * Percy DUDLEY · RAP-2026-0081 · ATM Little Seoul 23/12 · clos plea 403+301 · MIN 2 · 268 $.
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-percy-dudley-atm-little-seoul-plea-dec2026.ts
 */
import {
  AssignmentRole,
  MatterChargeProsecutionStatus,
  MatterChargeStrategy,
  MatterEventType,
  MatterOrigin,
  MatterStatus,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { allocateMatterNumber } from "../../apps/web-scorp/src/lib/matter/allocate-matter-number.ts";
import { formatPersonName } from "../../apps/web-scorp/src/lib/client-record.ts";
import { analyzePoliceReportV1 } from "../../apps/web-scorp/src/lib/legal/report-analyzer-v1.ts";
import { loadCorporaRegistry, repoRootDir } from "./load-corpora-registry.ts";
import {
  matterCommisLawyerIds,
  PLEA_CLOSED_BILLING,
  upsertCommisPresencesForMatter,
} from "./lib/seed-commis-presence.ts";

const MATTER_TITLE = "Braquage ATM · Percy DUDLEY · Little Seoul · 23/12";
const REPORT_MAIN = "RAP-2026-0081 · Percy DUDLEY · 23/12";
const REPORT_SUITE = "RAP-2026-0081 · suite · plea";

const PLEA_TIER = "MIN 2";
const PLEA_FINE = 268;
const PLEA_MINUTES = 0;

const PROC_HINT = `Clos · plea MIN 2 · 403 ATM + 301 · ${PLEA_FINE} $ · ${PLEA_MINUTES} min. RAP-2026-0081 / D-2026-0464. Distinct episode 15/12 RAP-0075.`;

const RA_MAIN = `RAPPORT D'ARRESTATION · Dossier D-2026-0464 · Réf. RAP-2026-0081
LSPD · Nature : arrestation · Statut : en cours (avant clôture cabinet)
Rédigé 23/12/2026 22:46 · Auteur : Aziel Maddox #77 (Rookie)

Agents : Aziel Maddox · Ethan Miller.
Patrouille véhicule sérigraphié Police · appel braquage ATM.
Sur place : Percy Dudley · 0 otage.
Malgré les sommations, fuite en luge dans les canaux (Little Seoul, secteur magasin de vêtements).
Interpellation 23/12/2026 22:35 · droits lus 22:41.
Demande nourriture, eau, avocat.

Fouille : pied de biche saisi.
Cellule · interrogatoire sans renseignement utile.

Chefs au RA (avant accord, barème MDT ~60 % · avocat : non) :
Art. 403 braquage · modalité ATM — 150 $ / 4 mois
Art. 301 refus d'obtempérer — 450 $ / 3 mois
Récap RA : amende totale 600 $ · peine totale 7 mois · max affiché 1 000 $.`;

const RA_SUITE = `RAPPORT D'ARRESTATION · RAP-2026-0081 · suite · clôture cabinet

Plaidé coupable sur les deux chefs retenus au dossier initial.

Chefs retenus (accord) :
· Art. 403 braquage · circonstance aggravante distributeur ATM · qty 1
· Art. 301 refus d'obtempérer · qty 1

Palier ${PLEA_TIER} · amende totale : ${PLEA_FINE} $ · détention : ${PLEA_MINUTES} min.
Avocat : assistance à la comparution plea (demande formulée au poste).

Faits admis (limités) : participation à l'épisode braquage ATM du 23/12/2026 et refus d'obtempérer (fuite en luge après sommation), dans le cadre de l'accord.
Pied de biche : saisi · sort selon procédure.

Note pièces : captures inventaire « Fouille - Mowzert » à rapprocher de l'identité Dudley (anomalie libellé MDT).`;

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
  if (!u) throw new Error("staff manquant");
  return u.id;
}

async function lawyerId(name: string) {
  const u = await scorpDb.user.findFirst({
    where: { profile: { displayName: { equals: name, mode: "insensitive" } } },
    select: { id: true },
  });
  if (!u) throw new Error(`avocat introuvable: ${name}`);
  return u.id;
}

async function ensureReport(
  matterId: string,
  title: string,
  rawText: string,
  reportedAt: Date,
  author: string,
  place: string,
  userId: string,
) {
  const exists = await scorpDb.policeReport.findFirst({
    where: { matterId, title },
    select: { id: true },
  });
  if (exists) {
    await scorpDb.policeReport.update({
      where: { id: exists.id },
      data: { rawText, reportedAt, author, place },
    });
    return;
  }
  const report = await scorpDb.policeReport.create({
    data: {
      matterId,
      title,
      rawText,
      unit: "LSPD",
      author,
      place,
      reportedAt,
      createdById: userId,
    },
  });
  const structured = analyzePoliceReportV1(rawText);
  await scorpDb.reportAnalysis.create({
    data: { reportId: report.id, structured: structured as object, published: false },
  });
}

async function main() {
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;
  const staff = await staffId();
  const zacharyId = await lawyerId("Zachary Sinclair");
  const displayName = formatPersonName("Percy Dudley");
  const factsAt = new Date("2026-12-23T21:35:00.000Z");
  const openedAt = new Date("2026-12-23T21:46:00.000Z");
  const pleaAt = new Date("2026-12-23T22:30:00.000Z");

  let matter = await scorpDb.matter.findFirst({
    where: { title: MATTER_TITLE },
    select: { id: true, number: true },
  });

  const client =
    (await scorpDb.clientRecord.findFirst({
      where: { displayName: { equals: displayName, mode: "insensitive" } },
    })) ??
    (await scorpDb.clientRecord.create({
      data: { displayName, createdById: staff },
    }));

  if (!matter) {
    const created = await scorpDb.$transaction(async (tx) => {
      const number = await allocateMatterNumber(tx, openedAt);
      const m = await tx.matter.create({
        data: {
          number,
          title: MATTER_TITLE,
          type: "PENAL",
          clientRecord: { connect: { id: client.id } },
          origin: MatterOrigin.COMMIS_OFFICE,
          status: MatterStatus.CLOSED,
          procedureHint: PROC_HINT,
          factsAt,
          openedAt,
          legalCorpusKey: corpusKey,
          titleLocked: true,
          notes: "Little Seoul · luge · pied de biche · ≠ ATM 15/12 SCORP (0075).",
        },
      });
      await tx.matterAssignment.create({
        data: { matterId: m.id, userId: zacharyId, role: AssignmentRole.LEAD, assignedById: staff },
      });
      return { id: m.id, number };
    });
    matter = created;
  } else {
    await scorpDb.matter.update({
      where: { id: matter.id },
      data: { status: MatterStatus.CLOSED, procedureHint: PROC_HINT },
    });
  }

  await ensureReport(
    matter.id,
    REPORT_MAIN,
    RA_MAIN,
    factsAt,
    "Aziel Maddox #77",
    "Little Seoul",
    staff,
  );
  await ensureReport(matter.id, REPORT_SUITE, RA_SUITE, pleaAt, "Accord DOJ", "Mission Row", staff);

  await scorpDb.matterCharge.deleteMany({ where: { matterId: matter.id } });

  const defs = [
    {
      id: "ART403",
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: `Plea ${PLEA_TIER} · lot global ${PLEA_FINE} $ · 403 agg. distributeur ATM.`,
      trialNotes: "Braquage ATM Little Seoul · 23/12.",
    },
    {
      id: "ART301",
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: `Plea ${PLEA_TIER} · lot global ${PLEA_FINE} $ · 301 fuite luge.`,
      trialNotes: "Refus d'obtempérer après sommation · canaux Little Seoul.",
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

  const eventLabel = "Plea 403+301 · clôture";
  if (!(await scorpDb.matterEvent.findFirst({ where: { matterId: matter.id, label: eventLabel } }))) {
    await scorpDb.matterEvent.create({
      data: {
        matterId: matter.id,
        occurredAt: pleaAt,
        eventType: MatterEventType.PLEA_NEGOTIATION,
        label: eventLabel,
        description: `403 ATM + 301 · ${PLEA_TIER} · ${PLEA_FINE} $ · ${PLEA_MINUTES} min.`,
        createdById: staff,
      },
    });
  }

  const note = `Captures RAP-2026-0081 (23/12). Clôture plea ${PLEA_FINE} $ · deux chefs. Épisode séparé du braquage ATM 15/12 (RAP-0075).`;
  if (
    !(await scorpDb.matterInternalNote.findFirst({
      where: { matterId: matter.id, content: { contains: "RAP-2026-0081" } },
    }))
  ) {
    await scorpDb.matterInternalNote.create({
      data: { matterId: matter.id, authorUserId: staff, content: note, pinned: true },
    });
  }

  const lawyers = await matterCommisLawyerIds(matter.id);
  await upsertCommisPresencesForMatter({
    matterId: matter.id,
    startedAt: pleaAt,
    createdByUserId: staff,
    leadLawyerUserId: lawyers.leadLawyerUserId,
    associateLawyerUserId: lawyers.associateLawyerUserId,
    notes: "Plea ATM Little Seoul · Percy DUDLEY",
    billing: PLEA_CLOSED_BILLING,
  });

  console.log(`OK ${matter.number} · ${MATTER_TITLE} · CLOSED · plea`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());