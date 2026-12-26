/**
 * Noah LINDHOLM · RAP-2026-0077 · Cypress conteneur 16/12 · clos plea 408 simple (sans agg.).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-noah-lindholm-cypress-plea-dec2026.ts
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

const MATTER_TITLE = "Conteneur Cypress · Noah LINDHOLM · 16/12";
const REPORT_MAIN = "RAP-2026-0077 · Noah LINDHOLM · 16/12";
const REPORT_SUITE = "RAP-2026-0077 · suite · plea";

const PLEA_TIER = "MIN 2";
const PLEA_FINE = 160;
const PLEA_MINUTES = 0;

const PROC_HINT = `Clos · plea Art. 408 effraction simple (sans agg.) · ${PLEA_TIER} ${PLEA_FINE} $ · ${PLEA_MINUTES} min. 301 abandonné. RAP-0077 / D-2026-0440. ≠ 2890 Rockford · ≠ 7114 Pacific.`;

const RA_MAIN = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0077 · Dossier D-2026-0440
LSPD · Mission Row · RAP page 1/2
RA : Noah Lindholm · 16/12/2026 · Effraction conteneur & refus d'ob
Rédigé 15/12/2026 23:57 · Auteur : Kane O'Connor #59 · Officier 2

Patrouille véhicule sérigraphié Police · agents 77 Eziel Maddox et 59 Kane O'Connor.
Appel effraction conteneur · quartier industriel Cypress Flats.
Individu repéré : Cuir AOD · chapeau bleu/noir.
Interpellation Noah LINDHOLM 16/12/2026 23:38 · menotté · palpé · convoyé poste.
23:49 : Miranda · demande avocat.

Fouille : pied de biche saisi · mis sous scellé. Cellule · interrogatoire sans renseignement utile.

Chefs au RA (avant accord) :
Art. 301 refus d'obtempérer — 450 $ / 3 mois
Art. 408 effraction · agg. effraction suivie d'un vol — 480 $ / 3 mois
Barème : nominale 60 % · avocat oui (-10 %) · max encouru 1 550 $
Suite RA : amende totale 837 $ · peine totale 6 mois · peines compl. aucune.

DL SA 00 000 966 · né 13/07/2002. Fouille inventaire : gilet, jerrycan, arme, masque, crochet, etc. (non tous en chefs RA).`;

const RA_SUITE = `RAPPORT D'ARRESTATION · RAP-2026-0077 · suite · clôture cabinet

Plaidé coupable requalifié avec le DOJ.

Abandon Art. 301 refus d'obtempérer.
Abandon circonstance aggravante Art. 408 (effraction suivie d'un vol).

Chef retenu : Art. 408 effraction · sans aggravante · qty 1 · palier ${PLEA_TIER}.
Amende : ${PLEA_FINE} $ · Détention : ${PLEA_MINUTES} min.
Avocat présent (demande au poste 23:49).

Faits admis (limités) : participation à l'épisode d'effraction sur conteneur secteur Cypress Flats le 16/12/2026, qualification retenue au sens de l'accord, sans admission de vol au sens de l'agg. écartée.`;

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
  const lazarusId = await lawyerId("Lazarus Sinclair");
  const displayName = formatPersonName("Noah Lindholm");
  const factsAt = new Date("2026-12-16T22:38:00.000Z");
  const openedAt = new Date("2026-12-15T22:57:00.000Z");

  let matter = await scorpDb.matter.findFirst({
    where: { title: MATTER_TITLE },
    select: { id: true, number: true },
  });

  if (!matter) {
    const client =
      (await scorpDb.clientRecord.findFirst({
        where: { displayName: { equals: displayName, mode: "insensitive" } },
      })) ??
      (await scorpDb.clientRecord.create({
        data: { displayName, phoneRp: "55502267", createdById: staff },
      }));

    const created = await scorpDb.$transaction(async (tx) => {
      const number = await allocateMatterNumber(tx, openedAt);
      const m = await tx.matter.create({
        data: {
          number,
          title: MATTER_TITLE,
          type: "PENAL",
          clientRecordId: client.id,
          origin: MatterOrigin.COMMIS_OFFICE,
          status: MatterStatus.CLOSED,
          procedureHint: PROC_HINT,
          factsAt,
          openedAt,
          legalCorpusKey: corpusKey,
          titleLocked: true,
          notes: "Cypress Flats conteneur · pied de biche scellé.",
        },
      });
      await tx.matterAssignment.create({
        data: { matterId: m.id, userId: zacharyId, role: AssignmentRole.LEAD, assignedById: staff },
      });
      await tx.matterAssignment.create({
        data: {
          matterId: m.id,
          userId: lazarusId,
          role: AssignmentRole.ASSOCIATE,
          assignedById: staff,
        },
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
    "Kane O'Connor #59",
    "Cypress Flats",
    staff,
  );
  await ensureReport(
    matter.id,
    REPORT_SUITE,
    RA_SUITE,
    new Date("2026-12-16T23:00:00.000Z"),
    "Accord DOJ",
    "Mission Row",
    staff,
  );

  await scorpDb.matterCharge.deleteMany({ where: { matterId: matter.id } });

  const defs = [
    {
      id: "ART408",
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: `Plea ${PLEA_TIER} : ${PLEA_FINE} $ · ${PLEA_MINUTES} min · 408 sans agg.`,
      trialNotes: "Effraction conteneur Cypress · agg. vol abandonnée.",
    },
    {
      id: "ART301",
      status: MatterChargeProsecutionStatus.DROPPED,
      strategy: MatterChargeStrategy.PLEA,
      retained: false,
      pleaNotes: "Abandonné dans le cadre du plea.",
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

  const eventLabel = "Plea 408 simple · clôture";
  if (!(await scorpDb.matterEvent.findFirst({ where: { matterId: matter.id, label: eventLabel } }))) {
    await scorpDb.matterEvent.create({
      data: {
        matterId: matter.id,
        occurredAt: new Date("2026-12-16T23:30:00.000Z"),
        eventType: MatterEventType.PLEA_NEGOTIATION,
        label: eventLabel,
        description: `301 et agg. 408 vol rayés. 408 seul ${PLEA_FINE} $ / ${PLEA_MINUTES} min (${PLEA_TIER}).`,
        createdById: staff,
      },
    });
  }

  const note = `Clôture plea Cypress · ${PLEA_FINE} $ · 408 sans circonstance aggravante.`;
  if (
    !(await scorpDb.matterInternalNote.findFirst({
      where: { matterId: matter.id, content: { contains: "Cypress" } },
    }))
  ) {
    await scorpDb.matterInternalNote.create({
      data: { matterId: matter.id, authorUserId: staff, content: note, pinned: true },
    });
  }

  const lawyers = await matterCommisLawyerIds(matter.id);
  await upsertCommisPresencesForMatter({
    matterId: matter.id,
    startedAt: new Date("2026-12-16T23:30:00.000Z"),
    createdByUserId: staff,
    leadLawyerUserId: lawyers.leadLawyerUserId,
    associateLawyerUserId: lawyers.associateLawyerUserId,
    notes: "Plea Cypress conteneur · Noah LINDHOLM",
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