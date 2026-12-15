/**
 * Import affaires Brady Kiri depuis RA (one-shot).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-kiri-matters.ts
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
import { analyzePoliceReportV1 } from "../../apps/web-scorp/src/lib/legal/report-analyzer-v1.ts";
import { formatPersonName } from "../../apps/web-scorp/src/lib/client-record.ts";
import { loadCorporaRegistry, repoRootDir } from "./load-corpora-registry.ts";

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

const CLIENT_NAME = "Brady Kiri";
const HINT_4343 =
  "Bracelet électronique (contrôle avant jugement). Affaire Rockford 05/12 · procès distinct du dossier poursuite 09/12 (3370). Pas de citation. Chefs non confirmés DOJ.";
const HINT_3370 =
  "Bracelet électronique (contrôle avant jugement). Affaire poursuite 09/12 · procès distinct du dossier Rockford 05/12 (4343). Même client. Pas de citation. Chefs non confirmés DOJ.";

const RA_05_12 = `RA : De patrouille portée à bord d'un véhicule sérigraphié police,
Sommes appelés sur une demande de renfort après braquage de bijouterie,

Où, étant à Rockford Hills,
Constatons la présence de 4 individus et de 4 otages
Individu démasqué et revendiquant MHD
Malgré nos injonctions, les individus prennent la fuite à bord d'un véhicule Sultan volé

Parvenons à interpeller 2 individus : Brady Kiri et Jurt Santian, faisant l'objet de procédure distincte.
Mr Kiri est interpellé le 05/12 à 01H10
Ces derniers sont menottés, palpés et conduits au service.

Procédons à la lecture des droits à 01:23 (le 05/12/2026) de Monsieur Kiri, ce dernier ne fait valoir aucun de ces derniers.
Monsieur Kiri n'est trouvé porteur d'aucun élément utile à l'enquête lors de sa fouille.

Deux chefs d'inculpation supplémentaires lui sont ajoutés à la suite de faits illégaux récemment commis et mis au jour :
Kidnapping de deux agents de police.
Braquage d'une agence Fleeca

Monsieur Kiri est placé en cellule pour la nuit et ne communique aucune information utile aux services de police lors de l'interrogatoire.
Montant de l'amende provisoir : 32 550`;

const RA_09_12 = `RA : De patrouille portée à bord d'un véhicule sérigraphié police, indicatif Adam 92, composé de l'agent Aziel Maddox (matricule 77) et de l'agent James Torrento (matricule 92),

Sommes appelés pour un braquage en cours dans une bijouterie.

Où, étant sur place,
Constatons la présence de trois (3) individus ainsi que de deux (2) otages retenus à l'intérieur de l'établissement.
L'individu est vêtus d'un Beret beige, cargo de couleur foncé et un haut clair.

Une négociation est engagée avec les individus. Ces derniers revendiquent la possibilité de prendre la fuite en échange de la libération des deux otages. Après validation de l'accord, les deux otages sont libérés sains et saufs.

Les individus prennent alors la fuite à bord d'un véhicule de type Sultan GRISE, véhicule volé sans plaque.

Nous engageons une course-poursuite avec l'Adam 92, appuyés en renfort par l'Adam 38, composé de l'agent Blue Berry.
Après environ vingt (20) minutes de poursuite en milieu urbain, le véhicule des fuyards est impliqué dans un grave accident de la circulation. Les services EMS sont requis sur place et prennent en charge les individus blessés.

Procédons à la lecture des droits à 00h35 (le 09/12/2026) de Monsieur Brady KIRI effectuée par l'agent James Torrento. Ce dernier ne fait valoir aucun de ses droits.
Lors de sa fouille, aucune arme n'est retrouvée sur Monsieur KIRI.

Chefs d'accusation retenus :

Complicité de braquage à main armée (bijouterie)
Complicité de prise d'otages (2 otages)
Participation à une course-poursuite / refus d'obtempérer

Monsieur KIRI Brady est placé en cellule pour une durée de [XXhXX]

Montant de l'amende appliquée : [montant] $`;

const CHARGE_NOTE = "Chef issu du RA LSPD uniquement. Confirmation DOJ en attente.";

type MatterSpec = {
  titleKey: string;
  title: string;
  factsAt: Date;
  openedAt: Date;
  reportTitle: string;
  rawText: string;
  chargeIds: { id: string; qty?: number; trialNotes?: string }[];
  internalNote: string;
  procedureHint: string;
};

const SPECS: MatterSpec[] = [
  {
    titleKey: "Rockford bijouterie MHD · Brady KIRI · 05/12",
    title: "Rockford bijouterie MHD · Brady KIRI · 05/12",
    factsAt: new Date("2026-12-05T01:10:00.000Z"),
    openedAt: new Date("2026-12-05T01:10:00.000Z"),
    reportTitle: "RA renfort bijouterie Rockford 05/12",
    rawText: RA_05_12,
    chargeIds: [
      { id: "ART403", trialNotes: "Braquage bijouterie (contexte MHD). " + CHARGE_NOTE },
      { id: "ART301", trialNotes: "Course-poursuite / refus. " + CHARGE_NOTE },
      { id: "ART208", qty: 2, trialNotes: "Kidnapping de deux agents LSPD (ajout postérieur). " + CHARGE_NOTE },
      { id: "ART403", trialNotes: "Braquage agence Fleeca (ajout postérieur). " + CHARGE_NOTE },
    ],
    internalNote:
      "Co-interpellé Jurt Santian (procédure distincte, non rattaché). Amende provisoire RA : 32 550 $. Pas de plea : procès visé.",
    procedureHint: HINT_4343,
  },
  {
    titleKey: "Bijouterie poursuite · Brady KIRI · 09/12",
    title: "Bijouterie poursuite · Brady KIRI · 09/12",
    factsAt: new Date("2026-12-09T00:35:00.000Z"),
    openedAt: new Date("2026-12-09T00:35:00.000Z"),
    reportTitle: "RA Adam-92 bijouterie poursuite 09/12",
    rawText: RA_09_12,
    chargeIds: [
      { id: "ART403", trialNotes: "Complicité braquage armé bijouterie. " + CHARGE_NOTE },
      { id: "ART208", qty: 2, trialNotes: "Complicité prise d'otages (2). " + CHARGE_NOTE },
      { id: "ART301", trialNotes: "Course-poursuite / refus d'obtempérer. " + CHARGE_NOTE },
    ],
    internalNote:
      "RA incomplet : durée cellule [XXhXX] et montant amende [montant] à obtenir auprès du LSPD. Agents : Maddox 77, Torrento 92, renfort Berry Adam-38.",
    procedureHint: HINT_3370,
  },
];

async function resolveStaffUserId(): Promise<string> {
  const prefer = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
  });
  if (prefer) return prefer.id;
  const fallback = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["ASSISTANT"] } },
    orderBy: { createdAt: "asc" },
  });
  if (!fallback) throw new Error("aucun utilisateur staff pour LEAD");
  return fallback.id;
}

async function ensureClient(createdById: string) {
  const displayName = formatPersonName(CLIENT_NAME);
  const existing = await scorpDb.clientRecord.findFirst({
    where: { displayName: { equals: displayName, mode: "insensitive" } },
  });
  if (existing) return existing;
  return scorpDb.clientRecord.create({
    data: { displayName, createdById },
  });
}

async function importMatter(
  spec: MatterSpec,
  clientRecordId: string,
  leadUserId: string,
  assignedById: string,
  corpusKey: string,
) {
  const dup = await scorpDb.matter.findFirst({
    where: { title: spec.title },
    select: { id: true, number: true },
  });
  if (dup) {
    console.log(`SKIP (existe déjà) ${dup.number} · ${spec.title}`);
    return dup.id;
  }

  const matterId = await scorpDb.$transaction(async (tx) => {
    const number = await allocateMatterNumber(tx, spec.openedAt);
    const matter = await tx.matter.create({
      data: {
        number,
        title: spec.title,
        type: "PENAL",
        clientRecordId,
        origin: MatterOrigin.COMMIS_OFFICE,
        status: MatterStatus.OPEN,
        openedAt: spec.openedAt,
        factsAt: spec.factsAt,
        legalCorpusKey: corpusKey,
        procedureHint: spec.procedureHint,
      },
    });

    await tx.matterAssignment.create({
      data: {
        matterId: matter.id,
        userId: leadUserId,
        role: AssignmentRole.LEAD,
        assignedById,
      },
    });

    await tx.matterEvent.create({
      data: {
        matterId: matter.id,
        eventType: "CABINET_TAKEN",
        label: "Prise en charge cabinet",
        description: "Ouverture du dossier (import RA)",
        occurredAt: spec.openedAt,
        createdById: assignedById,
      },
    });

    await tx.matterEvent.create({
      data: {
        matterId: matter.id,
        eventType: "ARREST_MEA",
        label: "Interpellation / fin de phase police (RA)",
        description: "Phase police close sur le RA ; poursuites et procès à venir.",
        occurredAt: spec.factsAt,
        createdById: assignedById,
      },
    });

    const report = await tx.policeReport.create({
      data: {
        matterId: matter.id,
        title: spec.reportTitle,
        rawText: spec.rawText,
        unit: spec.title.includes("Adam") ? "Adam-92" : "LSPD",
        reportedAt: spec.factsAt,
        createdById: assignedById,
      },
    });

    const structured = analyzePoliceReportV1(spec.rawText);
    await tx.reportAnalysis.create({
      data: {
        reportId: report.id,
        structured: structured as object,
        published: false,
      },
    });

    await tx.matterInternalNote.create({
      data: {
        matterId: matter.id,
        authorUserId: assignedById,
        content: spec.internalNote,
        pinned: true,
      },
    });

    return matter.id;
  });

  const chargeCount = await scorpDb.matterCharge.count({ where: { matterId } });
  let order = chargeCount;
  for (const ch of spec.chargeIds) {
    const inf = loadInfraction(ch.id, corpusKey);
    if (!inf) {
      console.warn(`   charge ignorée (infraction inconnue): ${ch.id}`);
      continue;
    }
    await scorpDb.matterCharge.create({
      data: {
        matterId,
        sortOrder: order++,
        corpusKey,
        infractionId: inf.id,
        infractionCode: inf.article,
        label: inf.label,
        category: inf.category,
        baseFine: inf.fineBase,
        baseJailMinutes: inf.custodyMinutesBase,
        qty: ch.qty ?? 1,
        prosecutionStatus: MatterChargeProsecutionStatus.ARRESTED,
        trialNotes: ch.trialNotes ?? null,
      },
    });
  }

  console.log(`OK ${spec.title}`);
  const m = await scorpDb.matter.findUnique({ where: { id: matterId }, select: { number: true, id: true } });
  console.log(`   → ${m?.number}  /portal/matters/${m?.id}`);
  return matterId;
}

async function main() {
  const leadUserId = await resolveStaffUserId();
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;
  const client = await ensureClient(leadUserId);

  console.log(`Client: ${client.displayName} (${client.id})`);
  console.log(`Lead: ${leadUserId}`);
  console.log(`Corpus: ${corpusKey}`);

  for (const spec of SPECS) {
    await importMatter(spec, client.id, leadUserId, leadUserId, corpusKey);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());