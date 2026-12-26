/**
 * Jason SULLY · RAP-2026-0070 · freeway 13/12 · clos (plea, 301 abandonné).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-jason-sully-matter.ts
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

const MATTER_TITLE = "Jason SULLY · Freeway EST · 13/12";
const REPORT_MAIN = "RAP-2026-0070 · Jason SULLY · 13/12";
const REPORT_SUITE = "RAP-2026-0070 · suite · peine";

const RA_MAIN = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0070 · Dossier D-2026-0424
LSPD · Mission Row · émis 13/12/2026 01:58 · rédigé 13/12/2026 01:48
Auteur : André KEATON #98 (Staff) · Agents : André KEATON #98, Ashton Smotherwilf #53

Patrouille véhicule sérigraphié Police. Renfort Freeway EST · poursuite de deux individus.
Malgré ordre d'arrêt, fuite en véhicule immatriculation X.
Interception de Jason SULLY le 13/12/2026 à 01:30 · menotté · palpé · convoyé au poste.

01:35 : demande examen médical et avocat.
Fouille : saisie TEC-9 (pistolet-mitrailleur) · série UX-558424 (capture jointe au RA suite).
01:38 : placement cellule. Interrogatoire sans renseignement utile.

Chefs au RA (avant accord) :
Art. 701-3-2 acquisition non réglementaire arme cat. B — 3 750 $ / 0 mois
Art. 301 refus d'obtempérer — 1 500 $ / 0 mois
Barème affiché : nominale 60 % · max encouru 8 750 $ · avocat : non (au moment du RA).

(Source : capture RA LSPD PDF · pages 1-2)`;

const RA_SUITE = `RAPPORT D'ARRESTATION · RAP-2026-0070 · suite

Amende totale : 5 250 $
Peine totale : 0 mois
Peines complémentaires : aucune

Identité (permis San Andreas) : Jason SULLY · né 10/10/2005 · DL SA 00 000 910 · exp. 15/11/2034.
Taille 193 cm · 95 kg.

Clôture dossier : plea accordé avec le DOJ / parquet. Art. 301 refus d'obtempérer abandonné.
Amende retenue : 5 250 $ (barème 60 % sur l'exposition initiale, chef armes maintenu).
0 mois de détention.`;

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
  const displayName = formatPersonName("Jason Sully");
  const factsAt = new Date("2026-12-13T00:30:00.000Z");
  const openedAt = new Date("2026-12-13T00:48:00.000Z");
  const procedureHint =
    "Clos · plea accordé · Art. 301 abandonné · amende 5 250 $ · 0 mois. RAP-2026-0070 / D-2026-0424.";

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
        data: {
          displayName,
          notes: "DL SA 00 000 910 · né 10/10/2005.",
          createdById: userId,
        },
      }));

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
          notes: "Affaire freeway · arme TEC-9 UX-558424.",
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
    "André KEATON #98",
    "Freeway EST",
    userId,
  );
  await ensureReport(
    matter.id,
    REPORT_SUITE,
    RA_SUITE,
    new Date("2026-12-13T01:58:00.000Z"),
    "André KEATON #98",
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
      id: "ART701_3_2",
      status: MatterChargeProsecutionStatus.MAINTAINED,
      strategy: MatterChargeStrategy.PLEA,
      retained: true,
      pleaNotes: "Plea : amende totale dossier 5 250 $ · 0 mois.",
      trialNotes: "TEC-9 saisie · série UX-558424 · cat. B.",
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

  const eventLabel = "Plea accordé · clôture";
  const hasEvent = await scorpDb.matterEvent.findFirst({
    where: { matterId: matter.id, label: eventLabel },
  });
  if (!hasEvent) {
    await scorpDb.matterEvent.create({
      data: {
        matterId: matter.id,
        occurredAt: new Date("2026-12-13T02:00:00.000Z"),
        eventType: MatterEventType.PLEA_NEGOTIATION,
        label: eventLabel,
        description:
          "Abandon Art. 301. Amende 5 250 $ sur Art. 701-3-2 (barème 60 %). 0 mois.",
        createdById: userId,
      },
    });
  }

  const noteContent =
    "Captures RA PDF fournies au cabinet (13/12). Pas de pièce jointe binaire en base VPS.";
  const hasNote = await scorpDb.matterInternalNote.findFirst({
    where: { matterId: matter.id, content: { contains: "RAP-2026-0070" } },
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
    startedAt: new Date("2026-12-13T02:00:00.000Z"),
    createdByUserId: userId,
    leadLawyerUserId: lawyers.leadLawyerUserId,
    associateLawyerUserId: lawyers.associateLawyerUserId,
    notes: "Comparution plea · Jason SULLY · Freeway EST",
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