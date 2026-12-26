/**
 * Jayden PRICE · RAP-2026-0080 · Vespucci Beach stup 19/12 · clos plea (complicité 301 · complicité 803 ×15 · 306).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-jayden-price-vespucci-plea-dec2026.ts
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

const MATTER_TITLE = "Vespucci stup · Jayden PRICE · 19/12";
const REPORT_MAIN = "RAP-2026-0080 · Jayden PRICE · 19/12";
const REPORT_SUITE = "RAP-2026-0080 · suite · plea";

const PROC_HINT =
  "Clos · plea · complicité 301 · complicité 803 ×15 · 306. Cash 24 081 $ restitué. RAP-2026-0080 / D-2026-0453. Schafter TIC710.";

const RA_MAIN = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0080 · Dossier D-2026-0453
LSPD · Mission Row · RAP page 1/2
RA : Jayden Price · 19/12/2026 · Vespucci Beach · stup & refus d'ob
Rédigé 19/12/2026 23:20 · Auteur : Hayden Pierce #28 · Officier 3 · Statut : en cours (avant clôture cabinet)

Patrouille Vespucci Beach · unités A-24 et L-18.
Appel vente de stupéfiants · trois individus masqués · fuite en véhicule Schafter · plaque TIC710 (propriétaire Jayden Price).
Interception Jayden PRICE 19/12/2026 22:35 · fouille véhicule (coffre) · convoi poste.
Demande examen médical · avocat · nourriture. Silence à l'interrogatoire.

Saisie : 15 pochons weed · 24 081 $ en espèces (scellés au RA).

Chefs au RA (avant accord, barème MDT ~60 % · avocat -10 %) :
Art. 306 dissimulation du visage dans l'espace public — 90 $ / 0 mois
Art. 803 possession illicite de stupéfiants — 30 $ / 3 mois
Art. 301 refus d'obtempérer · complicité — 337 $ / 1 mois
Récap RA : amende totale 411 $ · peine totale 4 mois · max affiché 762 $.

DL SA 00 000 857 · né 01/02/2003. Photos MDT : permis, mugshot, booking, inventaire, coffre, fiche véhicule.`;

const RA_SUITE = `RAPPORT D'ARRESTATION · RAP-2026-0080 · suite · clôture cabinet

Plaidé coupable avec le DOJ sur la base suivante.

Chefs retenus :
· Complicité d'art. 301 refus d'obtempérer
· Complicité d'art. 803 possession illicite de stupéfiants · qty 15
· Art. 306 dissimulation du visage dans l'espace public

Autres qualifications initiales écartées ou requalifiées dans le cadre de l'accord (chef principal 301 / délit de fuite non retenus tels qu'au RA initial).

Restitution des 24 081 $ en espèces saisis au client (non conservés à titre de confiscation définitive).
15 pochons weed : sort conforme à la peine / scellés (hors restitution cash).

Avocat présent (demande au poste). Faits admis limités aux chefs retenus ci-dessus, sans extension aux chefs abandonnés ou non poursuivis.`;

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
  const displayName = formatPersonName("Jayden Price");
  const factsAt = new Date("2026-12-19T21:35:00.000Z");
  const openedAt = new Date("2026-12-19T22:20:00.000Z");
  const pleaAt = new Date("2026-12-19T23:45:00.000Z");

  let matter = await scorpDb.matter.findFirst({
    where: { title: MATTER_TITLE },
    select: { id: true, number: true },
  });

  const client =
    (await scorpDb.clientRecord.findFirst({
      where: { displayName: { equals: displayName, mode: "insensitive" } },
    })) ??
    (await scorpDb.clientRecord.create({
      data: {
        displayName,
        createdById: staff,
        notes: "DL SA 00 000 857 · né 01/02/2003.",
      },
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
          notes: "Vespucci 19/12 · Schafter TIC710 · cash restitué post-plea.",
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
    "Hayden Pierce #28",
    "Vespucci Beach",
    staff,
  );
  await ensureReport(
    matter.id,
    REPORT_SUITE,
    RA_SUITE,
    pleaAt,
    "Accord DOJ",
    "Mission Row",
    staff,
  );

  await scorpDb.matterCharge.deleteMany({ where: { matterId: matter.id } });

  const defs = [
    {
      id: "ART301",
      qty: 1,
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: "Plea · complicité art. 301 refus d'obtempérer.",
      trialNotes: "Complicité · épisode fuite véhicule Vespucci 19/12.",
    },
    {
      id: "ART803",
      qty: 15,
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: "Plea · complicité art. 803 · qty 15 pochons.",
      trialNotes: "Complicité possession · coffre Schafter TIC710.",
    },
    {
      id: "ART306",
      qty: 1,
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: "Plea · art. 306 dissimulation du visage (espace public).",
      trialNotes: "Masque · Vespucci Beach · 19/12.",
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
        qty: d.qty,
        prosecutionStatus: d.status,
        strategy: d.strategy,
        retained: d.retained,
        pleaNotes: d.pleaNotes,
        trialNotes: d.trialNotes,
        arrested: true,
      },
    });
  }

  const eventLabel = "Plea Vespucci · clôture";
  if (!(await scorpDb.matterEvent.findFirst({ where: { matterId: matter.id, label: eventLabel } }))) {
    await scorpDb.matterEvent.create({
      data: {
        matterId: matter.id,
        occurredAt: pleaAt,
        eventType: MatterEventType.PLEA_NEGOTIATION,
        label: eventLabel,
        description:
          "301 complicité · 803 complicité ×15 · 306. Cash 24 081 $ restitué. RAP-0080.",
        createdById: staff,
      },
    });
  }

  const note = `Captures RA RAP-2026-0080 (19/12). Clôture plea · restitution espèces 24 081 $. D-2026-0453.`;
  if (
    !(await scorpDb.matterInternalNote.findFirst({
      where: { matterId: matter.id, content: { contains: "RAP-2026-0080" } },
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
    notes: "Plea Vespucci · Jayden PRICE",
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