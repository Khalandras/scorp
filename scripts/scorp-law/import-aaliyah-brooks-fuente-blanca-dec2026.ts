/**
 * Aaliyah BROOKS · prise d'otage Fuente Blanca · DA-2026-0006 / ARR-2026-0082.
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-aaliyah-brooks-fuente-blanca-dec2026.ts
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

const CHARGE_NOTE = "Chef issu du DA / rapport LSPD · Confirmation DOJ en attente.";
const ZACHARY = "Zachary Sinclair";
const LAZARUS = "Lazarus Sinclair";
const CO_NOTE =
  "Épisode Fuente Blanca 22/12/2026 (6 ravisseurs dont Brooks). Otages libérés blessés. 3 interpellés après accident routier, 2 en fuite. Co-accusés : Kastylles Kall, Ivans Franklin, Malik Carter, 2 non identifiés. Walvin Winter (SLO, code 99) vs liste victimes « Calvin Winter » à recouper.";

const RAW_REPORT = `DOSSIER D'ARRESTATION · Réf. DA-2026-0006 · suite ARR-2026-0082
LSPD · Mission Row · émis 26/12/2026 22:05

Identité : Aaliyah Brooks · char_1048 · tél. 55503689 · né(e) 24/04/2005
Arrestation : 22/12/2026 23h33 · Miranda lus 24/12/2026 00h01 · avocat non demandé
Soins médicaux et nourriture : oui

Victimes listées : Calvin Winter, Noah Lindholm, Aleksander Yaro, John Freeks, Alexei Mercer
Témoins : agents LSPD & Matthew Carter
Force : pas d'usage force FDO · arme côté incident : oui · réanimée EMS : oui
Type incident (§6) : Prise d'otage

RAPPORT D'INTERVENTION (ARR-2026-0082 p.2)
22/12/2026 22h36 · Ferme au-dessus de Fuente Blanca
Lead terrain 38 Blue BERRY · négociation 24 Ethan MILLER
Ravisseurs (6) : Kastylles Kall, Ivans Franklin, Brooks Aaliyah, Malik Carter, 2 NNI
Otages (5) : Noah Lindholm, Calvin Winter, Aleksander Yaro, John Freeks, Alexei Mercer
Code 99 : SLO Walvin Winter pris en otage
22h46 : 6 individus masqués armés (matraques, pistolets), 5 otages
Négociation : otages contre hélico ; 2 otages contre 2 Beretta (LL-989778, WV-295399) ; retrait herses
Issue : 3 suspects arrêtés après accident ; 1 laissé sur place ; 2 fuyards en Greenwood EQJ144
Fouille Brooks : aucune arme saisie · casier néant
Rédacteur : Ethan Miller #24 · co-interpellateur Blue Berry #38`;

type SevenInfraction = {
  id: string;
  article: string;
  label: string;
  category: string;
  fineBase: number;
  custodyMinutesBase: number;
};

const TITLE = "Prise d'otage · Aaliyah BROOKS · Fuente Blanca 22/12";
const CLIENT_NAME = "Aaliyah Brooks";

const CHARGES: { id: string; trialNotes: string }[] = [
  {
    id: "ART208",
    trialNotes:
      "Prise d'otage / Kidnapping. 208 Cir.Agg. agent public (SLO Walvin Winter, code 99). Même opération : 5 otages civils (qualification distincte si le DOJ retient). " +
      CHARGE_NOTE,
  },
  {
    id: "ART401",
    trialNotes:
      "Vol de saisie (libellé chefs). Négociation pour 2 Beretta scellées LL-989778 & WV-295399. Fouille post-GAV : aucune arme saisie sur Brooks. " +
      CHARGE_NOTE,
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
  rawText: string,
  reportedAt: Date,
  userId: string,
) {
  const title = "ARR-2026-0082 · DA-2026-0006 · Aaliyah BROOKS";
  const exists = await scorpDb.policeReport.findFirst({
    where: { matterId, title },
    select: { id: true },
  });
  if (exists) {
    await scorpDb.policeReport.update({
      where: { id: exists.id },
      data: {
        rawText,
        reportedAt,
        author: "Ethan Miller #24",
        place: "Ferme Fuente Blanca",
      },
    });
    return;
  }
  const report = await scorpDb.policeReport.create({
    data: {
      matterId,
      title,
      rawText,
      unit: "LSPD",
      author: "Ethan Miller #24",
      place: "Ferme Fuente Blanca",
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

  const existing = await scorpDb.matter.findFirst({
    where: { title: TITLE },
    select: { id: true, number: true },
  });
  if (existing) {
    console.log(`SKIP ${existing.number} · ${TITLE}`);
    await ensureReport(existing.id, RAW_REPORT, new Date("2026-12-26T21:05:00.000Z"), staff);
    await upsertCommisPresencesForMatter({
      matterId: existing.id,
      startedAt: new Date("2026-12-22T22:30:00.000Z"),
      createdByUserId: staff,
      leadLawyerUserId: zacharyId,
      associateLawyerUserId: lazarusId,
      location: "Fuente Blanca",
      notes: "Prise d'otage · Aaliyah BROOKS · 1er déplacement",
      billing: PLEA_OPEN_BILLING,
    });
    return;
  }

  const factsAt = new Date("2026-12-22T21:36:00.000Z");
  const openedAt = new Date("2026-12-26T21:05:00.000Z");
  const displayName = formatPersonName(CLIENT_NAME);

  const created = await scorpDb.$transaction(async (tx) => {
    let client = await tx.clientRecord.findFirst({
      where: { displayName: { equals: displayName, mode: "insensitive" } },
    });
    if (!client) {
      client = await tx.clientRecord.create({
        data: {
          displayName,
          notes: "char_1048 · 55503689 · né 24/04/2005",
          createdById: staff,
        },
      });
    }

    const number = await allocateMatterNumber(tx, openedAt);
    const matter = await tx.matter.create({
      data: {
        number,
        title: TITLE,
        type: "PENAL",
        clientRecordId: client.id,
        origin: MatterOrigin.COMMIS_OFFICE,
        status: MatterStatus.OPEN,
        procedureHint:
          "DA-2026-0006 · ARR-2026-0082. Prise d'otage Fuente Blanca 22/12. GAV 23h33. Miranda 24/12 00h01 · pas d'avocat au poste. Dossier LSPD ouvert côté police.",
        factsAt,
        openedAt,
        legalCorpusKey: corpusKey,
        titleLocked: true,
      },
    });

    await tx.matterAssignment.create({
      data: { matterId: matter.id, userId: zacharyId, role: AssignmentRole.LEAD, assignedById: staff },
    });
    await tx.matterAssignment.create({
      data: {
        matterId: matter.id,
        userId: lazarusId,
        role: AssignmentRole.ASSOCIATE,
        assignedById: staff,
      },
    });

    await tx.matterEvent.create({
      data: {
        matterId: matter.id,
        eventType: "CABINET_TAKEN",
        label: "Prise en charge cabinet",
        description: "Ouverture dossier · DA LSPD intégré",
        occurredAt: openedAt,
        createdById: staff,
      },
    });

    await tx.matterInternalNote.create({
      data: {
        matterId: matter.id,
        authorUserId: staff,
        content: CO_NOTE,
        pinned: true,
      },
    });

    let sortOrder = 0;
    for (const ch of CHARGES) {
      const inf = loadInfraction(ch.id, corpusKey);
      if (!inf) {
        console.warn("  infraction manquante", ch.id);
        continue;
      }
      await tx.matterCharge.create({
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
          prosecutionStatus: MatterChargeProsecutionStatus.ARRESTED,
          trialNotes: ch.trialNotes,
          arrested: true,
        },
      });
    }

    return { id: matter.id, number: matter.number };
  });

  await ensureReport(created.id, RAW_REPORT, openedAt, staff);
  await upsertCommisPresencesForMatter({
    matterId: created.id,
    startedAt: new Date("2026-12-22T22:30:00.000Z"),
    createdByUserId: staff,
    leadLawyerUserId: zacharyId,
    associateLawyerUserId: lazarusId,
    location: "Fuente Blanca",
    notes: "Prise d'otage · Aaliyah BROOKS · 1er déplacement",
    billing: PLEA_OPEN_BILLING,
  });
  console.log(`OK ${created.number} · ${TITLE} · OPEN`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());