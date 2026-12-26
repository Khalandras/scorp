/**
 * Noah LINDHOLM · RAP-2026-0071 · Rockford stup 15/12 · clos (plea requalifié).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-noah-lindholm-rockford-dec2026.ts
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

const MATTER_TITLE = "Rockford stup · Noah LINDHOLM · 15/12";
const REPORT_MAIN = "RAP-2026-0071 · Noah LINDHOLM · 15/12";
const REPORT_SUITE = "RAP-2026-0071 · suite · peine";

const RA_MAIN = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0071 · Dossier D-2026-0433
LSPD · Mission Row · émis 15/12/2026 00:18 · rédigé 15/12/2026 00:17
RA : Vente de stup · 15/12/26 · Auteur : Ethan Miller #24 · Officier 3

Patrouille véhicule banalisé (agents #24 et #59). Appel dealers secteur Rockford.
Signalement : polo Cuir AOD / chapeau blanc.
Interpellation Noah LINDHOLM 15/12/2026 00:01 · menotté · fouille · convoyé poste.
00:06 : Miranda · demande avocat.

Fouille : 1 pochon weed saisi. (Récit : second weed écarté « dangerosité », non retenu au barème.)

Chefs au RA (avant accord) :
Art. 802 revente illicite stup — 15 $ / 0 mois (par pochon)
Art. 803 possession stup · agg. lieu public sensible — 330 $ / 4 mois
Art. 306 dissimulation visage · agg. pour commettre infraction — 240 $ / 0 mois
Barème affiché : nominale 60 % · amende totale 585 $ · peine 4 mois · max 975 $ · avocat : non (récap MDT).

Interrogatoire : sans renseignement utile.`;

const RA_SUITE = `RAPPORT D'ARRESTATION · RAP-2026-0071 · suite

Amende totale (RA initial) : 585 $
Peine totale (RA initial) : 4 mois

Clôture cabinet : plaidé coupable requalifié avec le DOJ.
Radiation Art. 802 revente. Aucun chef vol à l'arraché / Art. 401.

Chefs retenus (palier MIN 2 · simulateur) :
Art. 803 possession · 1 pochon · agg. lieu public sensible — retenu 220 $ · 3 min
Art. 306 dissimulation · agg. visage pour commettre infraction — retenu 240 $ · 1 min

Total accord : 460 $ · 4 min détention.
Avocat présent en comparution. Faits admis : possession d'un pochon à Rockford et chefs 803/306 tels que retenus ; pas de vente ; pas de vol.`;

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
  const userId = await staffId();
  const displayName = formatPersonName("Noah Lindholm");
  const factsAt = new Date("2026-12-14T23:01:00.000Z");
  const openedAt = new Date("2026-12-14T23:17:00.000Z");
  const procedureHint =
    "Clos · plea requalifié · 802 rayé · 803+306 MIN 2 · 460 $ · 4 min. RAP-2026-0071 / D-2026-0433. Distinct Pacific 7114.";

  let matter = await scorpDb.matter.findFirst({
    where: { title: MATTER_TITLE },
    select: { id: true, number: true },
  });

  const client =
    (await scorpDb.clientRecord.findFirst({
      where: { displayName: { equals: displayName, mode: "insensitive" } },
    })) ??
    (await scorpDb.clientRecord.create({
      data: { displayName, phoneRp: "55502267", createdById: userId },
    }));

  if (!matter) {
    const matterId = await scorpDb.$transaction(async (tx) => {
      const number = await allocateMatterNumber(tx, openedAt);
      const m = await tx.matter.create({
        data: {
          number,
          title: MATTER_TITLE,
          type: "PENAL",
          clientRecordId: client.id,
          origin: MatterOrigin.COMMIS_OFFICE,
          status: MatterStatus.CLOSED,
          procedureHint,
          factsAt,
          openedAt,
          legalCorpusKey: corpusKey,
          titleLocked: true,
          notes: "Rockford 15/12 · stup · procédure séparée du Pacific.",
        },
      });
      await tx.matterAssignment.create({
        data: {
          matterId: m.id,
          userId,
          role: AssignmentRole.LEAD,
          assignedById: userId,
        },
      });
      return m.id;
    });
    matter = await scorpDb.matter.findUnique({
      where: { id: matterId },
      select: { id: true, number: true },
    });
  } else {
    await scorpDb.matter.update({
      where: { id: matter.id },
      data: { status: MatterStatus.CLOSED, procedureHint },
    });
  }

  if (!matter) throw new Error("matter manquant");

  await ensureReport(
    matter.id,
    REPORT_MAIN,
    RA_MAIN,
    factsAt,
    "Ethan Miller #24",
    "Rockford",
    userId,
  );
  await ensureReport(
    matter.id,
    REPORT_SUITE,
    RA_SUITE,
    new Date("2026-12-14T23:18:00.000Z"),
    "Ethan Miller #24",
    "Mission Row",
    userId,
  );

  await scorpDb.matterCharge.deleteMany({ where: { matterId: matter.id } });

  const defs: {
    id: string;
    status: MatterChargeProsecutionStatus;
    strategy: MatterChargeStrategy;
    retained: boolean;
    pleaNotes: string;
    trialNotes: string;
  }[] = [
    {
      id: "ART803",
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: "Plea MIN 2 : 220 $ · 3 min · agg. lieu public sensible · qty 1.",
      trialNotes: "803 Cir.Agg. Lieu public sensible · 1 pochon weed.",
    },
    {
      id: "ART306",
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: "Plea MIN 2 : 240 $ · 1 min · agg. visage pour commettre infraction.",
      trialNotes: "306 Cir.Agg. · requalifié au plaidoyer.",
    },
    {
      id: "ART802_REVENTE",
      status: MatterChargeProsecutionStatus.DROPPED,
      strategy: MatterChargeStrategy.PLEA,
      retained: false,
      pleaNotes: "Rayé · requalifié · pas d'admission de vente.",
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

  const eventLabel = "Plea requalifié · clôture";
  const hasEvent = await scorpDb.matterEvent.findFirst({
    where: { matterId: matter.id, label: eventLabel },
  });
  if (!hasEvent) {
    await scorpDb.matterEvent.create({
      data: {
        matterId: matter.id,
        occurredAt: new Date("2026-12-14T23:45:00.000Z"),
        eventType: MatterEventType.PLEA_NEGOTIATION,
        label: eventLabel,
        description:
          "802 abandonné. 803 + 306 MIN 2. Total 460 $ · 4 min. Pas de vol. Avocat présent.",
        createdById: userId,
      },
    });
  }

  const noteContent =
    "Captures RA RAP-2026-0071 fournies au cabinet (15/12). Affaire Rockford uniquement, sans lien Pacific SCORP-2026-7114.";
  const hasNote = await scorpDb.matterInternalNote.findFirst({
    where: { matterId: matter.id, content: { contains: "RAP-2026-0071" } },
  });
  if (!hasNote) {
    await scorpDb.matterInternalNote.create({
      data: {
        matterId: matter.id,
        authorUserId: userId,
        content: noteContent,
        pinned: true,
      },
    });
  }

  const lawyers = await matterCommisLawyerIds(matter.id);
  await upsertCommisPresencesForMatter({
    matterId: matter.id,
    startedAt: new Date("2026-12-14T23:45:00.000Z"),
    createdByUserId: userId,
    leadLawyerUserId: lawyers.leadLawyerUserId,
    associateLawyerUserId: lawyers.associateLawyerUserId,
    notes: "Plea Rockford stup · Noah LINDHOLM",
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