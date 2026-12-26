/**
 * Ernestio LOPEZ (RAP-2026-0074) · Percy DUDLEY (RAP-2026-0075) · braquage ATM 15/12.
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-atm-lopez-dudley-dec2026.ts
 */
import {
  AssignmentRole,
  MatterChargeProsecutionStatus,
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
  PLEA_OPEN_BILLING,
  upsertCommisPresencesForMatter,
} from "./lib/seed-commis-presence.ts";

const CHARGE_NOTE = "Chef issu du RA LSPD · Confirmation DOJ en attente.";
const CO_NOTE = `Même épisode ATM 15/12 (parking rouge). Présents sur scène : Ernestio LOPEZ, Percy DUDLEY, Jade VOSS, 4e non identifié. Traitements séparés (RAP-0074 / 0075).`;

const ZACHARY = "Zachary Sinclair";
const LAZARUS = "Lazarus Sinclair";

type SevenInfraction = {
  id: string;
  article: string;
  label: string;
  category: string;
  fineBase: number;
  custodyMinutesBase: number;
};

type MatterSpec = {
  clientName: string;
  title: string;
  reportRef: string;
  dossier: string;
  rawReport: string;
  reportedAt: Date;
  author: string;
  place: string;
  factsAt: Date;
  openedAt: Date;
  presenceAt: Date;
  procedureHint: string;
  clientNotes?: string;
  charges: { id: string; trialNotes: string }[];
};

const LOPEZ_RA = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0074 · Dossier D-2026-0434
LSPD · Mission Row · émis 15/12/2026 00:57 · rédigé 15/12/2026 00:33
RA : ATM · Lopez Ernestio · Auteur : Aziel Maddox #77 (Rookie)

Agents : Aziel Maddox #77, Blue Berry #38, Emilio Castillo #08.
Patrouille véhicule sérigraphié Police. Appel braquage ATM.
Sur place : Ernestio Lopez, Jade Voss, Percy Dudley, 4e individu non identifié. 0 otage.
Malgré ordre d'arrêt : fuite à pied vers parking rouge, séparation du groupe.
Interception de 3 individus (fiches séparées). Lopez arrêté 15/12/2026 00h15 · menotté · palpé · convoyé poste.
00h22 : Miranda · Lopez ne souhaite exercer aucun droit.
Fouille : pied de biche saisi (dangerosité). Jus d'ananas x6 (inventaire). DL SA 00 000 999 · né 09/02/2000.
Cellule XXHXX. Interrogatoire sans renseignement utile.
Récit amende 300 $ (non formalisée en chefs sur page 1).`;

const DUDLEY_RA = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0075 · Dossier D-2026-0435
LSPD · Mission Row · émis 15/12/2026 00:57 · rédigé 15/12/2026 00:34
RA : Percy Dudley · Refus d'ob & Braquage ATM · Auteur : Emilio Castillo #08

Patrouille (Blue #38, Aziel #77, Emilio #08). Appel braquage ATM.
Parking rouge : 4 individus. Ordre d'arrêt, fuite à pied. Un individu attrapé par le t-shirt et mis de côté.
Interception de 3 personnes. Percy Dudley interpellé 15/12/2026 00h15 · menotté · fouille · poste.
00h22 : Miranda · Dudley demande un avocat.
Saisies mises sous scellés (détail non listé au texte). Cellule 00h07. Interrogatoire sans renseignement utile.
Récit amende 300 $.`;

const MATTERS: MatterSpec[] = [
  {
    clientName: "Ernestio Lopez",
    title: "Braquage ATM · Ernestio LOPEZ · 15/12",
    reportRef: "RAP-2026-0074 · Ernestio LOPEZ · 15/12",
    dossier: "D-2026-0434",
    rawReport: LOPEZ_RA,
    reportedAt: new Date("2026-12-14T23:33:00.000Z"),
    author: "Aziel Maddox #77",
    place: "Parking rouge / ATM",
    factsAt: new Date("2026-12-14T23:15:00.000Z"),
    openedAt: new Date("2026-12-14T23:33:00.000Z"),
    presenceAt: new Date("2026-12-15T00:30:00.000Z"),
    procedureHint:
      "RA RAP-2026-0074. Braquage ATM + fuite. Miranda 00h22 · droits non exercés. Pied de biche saisi. Co-accusés Dudley, Jade Voss, 4e NNI.",
    clientNotes: "DL SA 00 000 999 · né 09/02/2000.",
    charges: [
      {
        id: "ART403",
        trialNotes: "403 Cir.Agg. Braquage distributeur ATM. " + CHARGE_NOTE,
      },
      {
        id: "ART301",
        trialNotes: "Refus d'obtempérer / fuite après sommation. " + CHARGE_NOTE,
      },
    ],
  },
  {
    clientName: "Percy Dudley",
    title: "Braquage ATM · Percy DUDLEY · 15/12",
    reportRef: "RAP-2026-0075 · Percy DUDLEY · 15/12",
    dossier: "D-2026-0435",
    rawReport: DUDLEY_RA,
    reportedAt: new Date("2026-12-14T23:34:00.000Z"),
    author: "Emilio Castillo #08",
    place: "Parking rouge / ATM",
    factsAt: new Date("2026-12-14T23:15:00.000Z"),
    openedAt: new Date("2026-12-14T23:34:00.000Z"),
    presenceAt: new Date("2026-12-15T00:45:00.000Z"),
    procedureHint:
      "RA RAP-2026-0075. Titre RA : refus d'ob + braquage ATM. Miranda 00h22 · avocat demandé. GAV ~7 min cellule. Co-accusés Lopez, Jade Voss.",
    charges: [
      {
        id: "ART403",
        trialNotes: "403 Cir.Agg. Braquage distributeur ATM. " + CHARGE_NOTE,
      },
      {
        id: "ART301",
        trialNotes: "Refus d'obtempérer (chef au titre du RA). " + CHARGE_NOTE,
      },
    ],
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
  const staff = await staffId();
  const zacharyId = await lawyerId(ZACHARY);
  const lazarusId = await lawyerId(LAZARUS);
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;

  for (const spec of MATTERS) {
    let matter = await scorpDb.matter.findFirst({
      where: { title: spec.title },
      select: { id: true, number: true },
    });

    const displayName = formatPersonName(spec.clientName);

    if (!matter) {
      const matterId = await scorpDb.$transaction(async (tx) => {
        let client = await tx.clientRecord.findFirst({
          where: { displayName: { equals: displayName, mode: "insensitive" } },
        });
        if (!client) {
          client = await tx.clientRecord.create({
            data: {
              displayName,
              notes: spec.clientNotes ?? null,
              createdById: staff,
            },
          });
        } else if (spec.clientNotes && !client.notes) {
          await tx.clientRecord.update({
            where: { id: client.id },
            data: { notes: spec.clientNotes },
          });
        }

        const number = await allocateMatterNumber(tx, spec.openedAt);
        const m = await tx.matter.create({
          data: {
            number,
            title: spec.title,
            type: "PENAL",
            clientRecordId: client.id,
            origin: MatterOrigin.COMMIS_OFFICE,
            status: MatterStatus.OPEN,
            procedureHint: spec.procedureHint,
            factsAt: spec.factsAt,
            openedAt: spec.openedAt,
            legalCorpusKey: corpusKey,
            titleLocked: true,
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

        await tx.matterInternalNote.create({
          data: {
            matterId: m.id,
            authorUserId: staff,
            content: `${CO_NOTE}\nDossier LSPD ${spec.dossier}.`,
            pinned: true,
          },
        });

        let sortOrder = 0;
        for (const ch of spec.charges) {
          const inf = loadInfraction(ch.id, corpusKey);
          if (!inf) continue;
          await tx.matterCharge.create({
            data: {
              matterId: m.id,
              sortOrder: sortOrder++,
              corpusKey,
              infractionId: inf.id,
              infractionCode: inf.article,
              label: inf.label,
              category: inf.category,
              baseFine: inf.fineBase,
              baseJailMinutes: inf.custodyMinutesBase,
              qty: 1,
              prosecutionStatus: MatterChargeProsecutionStatus.ARRESTED,
              trialNotes: ch.trialNotes,
              arrested: true,
            },
          });
        }

        return { id: m.id, number };
      });
      matter = { id: matterId.id, number: matterId.number };
      console.log(`OK ${matterId.number} · ${spec.title} · OPEN`);
    } else {
      console.log(`SKIP create ${matter.number} · ${spec.title}`);
    }

    await ensureReport(
      matter.id,
      spec.reportRef,
      spec.rawReport,
      spec.reportedAt,
      spec.author,
      spec.place,
      staff,
    );

    await upsertCommisPresencesForMatter({
      matterId: matter.id,
      startedAt: spec.presenceAt,
      createdByUserId: staff,
      leadLawyerUserId: zacharyId,
      associateLawyerUserId: lazarusId,
      notes: `ATM 15/12 · ${spec.clientName}`,
      billing: PLEA_OPEN_BILLING,
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());