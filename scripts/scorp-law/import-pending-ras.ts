/**
 * Import RA / gdocs sur affaires existantes (+ 2e dossier Sterling 12/12, Mike Johnson si absent).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-pending-ras.ts
 *        npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-pending-ras.ts --dry-run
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

const dryRun = process.argv.includes("--dry-run");
const CHARGE_NOTE = "Chef issu du RA LSPD / gdoc. Confirmation DOJ en attente.";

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

type RaAttach = {
  matterNumber: string;
  reportTitle: string;
  rawText: string;
  reportedAt: Date;
  unit?: string;
  author?: string;
  place?: string;
  chargeIds?: { id: string; qty?: number; trialNotes?: string }[];
  internalNote?: string;
};

type NewMatterRa = {
  clientName: string;
  title: string;
  factsAt: Date;
  openedAt: Date;
  procedureHint?: string;
  status?: MatterStatus;
} & Omit<RaAttach, "matterNumber">;

const GDOC_KAMAAL = `RAPPORT D'INTERVENTION – KAMAAL TYREEL

De patrouille portée à bord d'un véhicule sérigraphié Police, accompagnée des agents 08 Emilio Castillo et 40 Tatsuhikonosuke TESHIGAWARA

Sommes amenés à effectuer un contrôle de police sur Monsieur Jaysen Bennett.

Lors de ce contrôle, Monsieur Jaysen Bennett refuse de se soumettre aux injonctions des forces de l'ordre et prend la fuite à bord de sa moto.

Au cours de sa fuite, il percute de plein fouet un véhicule de type STX, provoquant un accident. À la suite de cet accident, Monsieur Jaysen Bennett déclare souffrir de douleurs et indique avoir besoin d'une prise en charge médicale.

Toutefois, aucun EMS n'étant disponible sur les lieux, la situation laisse apparaître une possible tentative de gagner du temps.

C'est alors que Monsieur Kamaal Tyreel, intervient afin de porter secours à Jaysen Bennett et de permettre sa récupération.

À la suite de cette intervention, l'agent 18 livan rivera knox engage une poursuite à l'encontre de Kamaal Tyreel.

Éléments concernant Kamaal Tyreel : pied-de-biche, couteau.

Poursuite abandonnée à la suite du Code 99 de l'agent 08. Kamaal Tyreel interpellé.

(Source : gdoc rapport d'intervention LSPD)`;

const GDOC_JACK = `RA : De patrouille portée à bord d'un véhicule sérigraphié police, accompagnée des agents Emilio Castillo, Blue Berry, Marie Jane Bloom et Brooklin Calloway,
Sommes appelés sur une alerte signalant des tirs en cours à la casse automobile, le 26/11/2026 à 23H33,

Où, étant à la casse automobile à 23H34,
Constatons la présence d'une quinzaine d'individus, dont plusieurs sont armés d'armes automatiques et d'armes de poing.

Apprenons que les agents Kane O'Connor, Tatsuhikonosuke Teshigawara, Ethan Miller et Vance Winchester, positionnés à proximité des lieux, ont essuyé des tirs directs de la part des individus présents.
À notre arrivée, la fusillade est terminée. Constatons plusieurs individus inconscients sur place, fortement susceptibles d'avoir été abattus par les individus ayant ouvert le feu sur nos agents.
Procédons à la sécurisation des lieux ainsi qu'à la stabilisation des individus présents et des agents au sol.
Aucun otage n'est signalé et aucune revendication particulière n'est rapportée.
Procédons à l'évacuation des personnes concernées en convoi vers le LSMD afin qu'elles puissent bénéficier d'une prise en charge médicale.
Sur place, procédons à des tests de détection de poudre sur les individus concernés, Jack Harlan afin de déterminer leur éventuelle implication dans les tirs.

Véhicules présents sur les lieux : Un Draugur jaune immatriculé 03XQL020, non enregistré.

Interpellations : Aucune interpellation individuelle renseignée à l'issue de cette intervention.
Lecture des droits : Lu le 28/11/2026 a 23H15
Fouille et saisies : Un pistolet, Un gilet par balle, munitions
Placement en cellule : Aucun placement en cellule renseigné.

Rapport rédigée par Officier 1 Tatsuhikonosuke Teshigawara
(Source : gdoc JACK HARLAN - RA)`;

const GDOC_JADE = `RA : De patrouille portée à bord d'un véhicule sérigraphié police, accompagnée des agents Emilio Castillo, Blue Berry, Marie Jane Bloom et Brooklin Calloway, Sommes appelés sur une alerte signalant des tirs en cours à la casse automobile, le 26/11/2026 à 23H33, Où, étant à la casse automobile à 23H34, Constatons la présence d'une quinzaine d'individus, dont plusieurs sont armés d'armes automatiques et d'armes de poing. Apprenons que les agents Kane O'Connor, Tatsuhikonosuke Teshigawara, Ethan Miller et Vance Winchester, positionnés à proximité des lieux, ont essuyé des tirs directs de la part des individus présents. À notre arrivée, la fusillade est terminée. Constatons plusieurs individus inconscients sur place, fortement susceptibles d'avoir été abattus par les individus ayant ouvert le feu sur nos agents. Procédons à la sécurisation des lieux ainsi qu'à la stabilisation des individus présents et des agents au sol. Aucun otage n'est signalé et aucune revendication particulière n'est rapportée. Procédons à l'évacuation des personnes concernées en convoi vers le LSMC afin qu'elles puissent bénéficier d'une prise en charge médicale. Sur place, procédons à des tests de détection de poudre sur les individus concernés, afin de déterminer leur éventuelle implication dans les tirs.

Véhicules présents sur les lieux : Un Draugur jaune immatriculé 03XQL020, non enregistré.

Interpellations : Convocation le 28/11 à 22h au poste de police
Lecture des droits : 22h04
Fouille et saisies : Faite au moment des faits
Placement en cellule : -

(Source : gdoc Jade Voss - RA)`;

const RA_SANTIAN_BIJ = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0061 · Dossier D-2026-0403
Livré le 09/12/2026 01:20 · Auteur : James Torrento #52

RA : Patrouille véhicule sérigraphié police, Adam-92 (agents James Torrento mat. 92, Axel Maddox).

Sommes appelés pour braquage en cours bijouterie.
Sur place : trois individus, deux otages. Négociation : libération des otages contre possibilité de fuite (accord validé).
Fuite en Sultan gris (véhicule volé sans plaque). Course-poursuite ~20 minutes, appui Adam-38 (Blue Berry).
Accident grave, EMS sur place.

Individus interpellés : Monsieur Brady KIRI (procédure distincte) et Monsieur Kurt SANTIAN.
Lecture des droits SANTIAN : 09/12/2026 vers 00h38.
Fouille : arme de poing type Beretta saisie sur Kurt SANTIAN.

Chefs retenus (barème affiché RA) :
Art. 403 — Braquage à main armée (bijouterie)
Art. 701-3-2 — Acquisition non réglementée d'armes catégorie B
Art. 209 — Kidnapping (2 otages)
Peines affichées RA : amende totale barème 60 % → 8 000 $ affichés, 0 mois FP, placement cellule 00h30 indiqué.

(Source : capture RA LSPD PDF)`;

const RA_STERLING_ATM = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0061 · Dossier D-2026-0398
Livré le 08/12/2026 00:01 · 07/12 RA : Sterling Kobe braquage ATM
Auteur : Shawn Frost #52 Officier 2

Patrouille sectorielle. Appel braquage DAB près de la place des cubes.
Suspect Kobe Sterling en fuite à bord d'un Sultan noir immatriculé 64TNH112.
Poursuite ~20 minutes, accident, interpellation.
Saisies : pied-de-biche, 1 898 $ cash.
Placé en cellule 23h30, silence à l'interrogatoire.
Amende appliquée : 3 825 $.

(Source : capture RA LSPD PDF)`;

const RA_STERLING_HOSP = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0067 · Dossier D-2026-0419
Livré le 12/12/2026 01:01 · RA 12/12/2026 Kobe Sterling
Auteur : Shawn Frost #52 Officier 2

Intervention avec véhicule SWAT (agents Frost, Pierce, Vance).
Vers 00h15 : individu blessé par arme à feu à l'hôpital (Kobe Sterling, sweat blanc, jogging).
Interception 00h25, test poudre positif, catégorie B sans permis.
Miranda 00h30, avocat + eau + nourriture demandés.
Saisies sous scellés : Beretta, 43 munitions 9 mm, pied-de-biche.
Cellule 00h33, silence à l'interrogatoire.

(Source : capture RA LSPD PDF)`;

const RA_FLINT_PACIFIC = `RAPPORT D'ARRESTATION · Réf. RAP-2024-0064 · Dossier D-2026-0399
Livré le 01/12/2026 01:13 · RA 01/12/2026 Flint, Jessy
Auteur : Shawn Frost #52

Patrouille avec Frost et stagiaire Zack Tucker. Appel 22h41 braquage Pacific Bank le 01/12/2026.
Vers 23h15 : poursuite quatre masqués Sultan noir. Sur Rancho, Monsieur Flint au volant d'une bétonnière volée bloque volontairement les unités LSPD.
Fuite à pied le long du canal, interpellation 23h50.
Miranda 00h03 au poste. Avocat + repas demandés.
Fouille : Beretta + 20 munitions 9 mm. Alcoolémie négative.
Motifs : arme cat. B, obstruction, refus d'obtempérer, vol engin pro.
Garde 00h15. Amende demandée : 12 750 $.

(Source : capture RA LSPD PDF)`;

const RA_KAILA_2011 = `RAPPORT D'ARRESTATION · Réf. RAP-2026-0012 · Dossier D-2026-0367
Livré le 20/11/2026 03:10 · RA Shellman Kaila refus d'obtempérer
Agents : Livan Rivera Knox #10, Kane O'conner

Patrouille Vinewood 20/11/2026. Kaila Shellman et Jack Harlan repérés.
Harlan : vente illégale de verre ; Shellman aide à la fuite.
Course-poursuite véhicule Shellman après sac à main. Collision avec unité NORA 18.
Véhicule : 40 munitions 9x19, 30 sachets non identifiés.
EMS. Shellman demande avocat 03h53.

(Source : capture RA LSPD PDF)`;

const RA_MIKE_JOHNSON = `RAPPORT D'ARRESTATION · Réf. RAP-2024-0060 · Dossier D-2024-0393
Livré le 07/12/2026 00:21 (émission) · créé 06/12/2026 23:47
Auteur : Camilo Garcia #27-8194

Patrouille Paleto 06/12/2026 23h30. Coups de feu entendus, Mike Johnson blessé au sol avec arme.
Test poudre positif. Participation fusillade + arme cat. B non réglementée.

Art. 201-3-2 : acquisition cat. B — 2 200 $ / 0 mois
Art. 303 : participation fusillade — 1 300 $ / 0 mois
Total barème 60 % : amende 2 100 $, 0 mois.

(Source : capture RA LSPD PDF — année ref corrigée en 2026)`;

const ATTACH: RaAttach[] = [
  {
    matterNumber: "SCORP-2026-4915",
    reportTitle: "RAP-2026-0061 · Kurt SANTIAN · bijouterie 09/12",
    rawText: RA_SANTIAN_BIJ,
    reportedAt: new Date("2026-12-09T00:38:00.000Z"),
    unit: "Adam-92",
    author: "James Torrento",
    place: "Bijouterie",
    chargeIds: [
      { id: "ART403", trialNotes: "Braquage bijouterie. " + CHARGE_NOTE },
      { id: "ART701_3_2", trialNotes: "Beretta cat. B. " + CHARGE_NOTE },
      { id: "ART208", qty: 2, trialNotes: "Prise d'otages (2). " + CHARGE_NOTE },
    ],
    internalNote: "RA Torrento 09/12. Kiri en dossier séparé 3370. Amende RA affichée 8 000 $ (barème 60 %).",
  },
  {
    matterNumber: "SCORP-2026-4655",
    reportTitle: "RAP-2026-0061 · ATM · 07/12",
    rawText: RA_STERLING_ATM,
    reportedAt: new Date("2026-12-07T22:48:00.000Z"),
    author: "Shawn Frost",
    place: "Place des cubes / DAB",
    chargeIds: [{ id: "ART403", trialNotes: "Braquage ATM. Amende RA 3 825 $. " + CHARGE_NOTE }],
    internalNote: "Client dossier : Coby STERLING (Kobe Sterling au RA).",
  },
  {
    matterNumber: "SCORP-2026-1819",
    reportTitle: "RAP-2024-0064 · Pacific · 01/12",
    rawText: RA_FLINT_PACIFIC,
    reportedAt: new Date("2026-12-01T23:50:00.000Z"),
    author: "Shawn Frost",
    place: "Pacific Bank / Rancho",
    chargeIds: [
      { id: "ART701_3_2", trialNotes: "Beretta. " + CHARGE_NOTE },
      { id: "ART301", trialNotes: "Refus / obstruction bétonnière. " + CHARGE_NOTE },
    ],
    internalNote:
      "Affaire clôturée au portail avec libellé 09/12 (autre passage?). Ce RA couvre les faits du 01/12.",
  },
  {
    matterNumber: "SCORP-2026-7040",
    reportTitle: "RAP-2026-0012 · Shellman · 20/11",
    rawText: RA_KAILA_2011,
    reportedAt: new Date("2026-11-20T03:00:00.000Z"),
    author: "Livan Rivera Knox",
    place: "Vinewood",
    chargeIds: [{ id: "ART301", trialNotes: "Refus / aide à la fuite. " + CHARGE_NOTE }],
    internalNote: "Harlan cité (vente verre) ; voir aussi dossier Harlan casse 26/11.",
  },
  {
    matterNumber: "SCORP-2026-8358",
    reportTitle: "Rapport d'intervention · Tyreel",
    rawText: GDOC_KAMAAL,
    reportedAt: new Date("2026-11-29T22:30:00.000Z"),
    author: "Castillo / Knox",
    internalNote: "Import gdoc. Affaire clôturée cabinet.",
  },
  {
    matterNumber: "SCORP-2026-1525",
    reportTitle: "gdoc · Casse auto · 26/11",
    rawText: GDOC_JACK,
    reportedAt: new Date("2026-11-26T23:33:00.000Z"),
    author: "Teshigawara",
    place: "Casse automobile",
    internalNote: "Convocation/droits 28/11. Incohérence possible date Miranda dans gdoc.",
  },
  {
    matterNumber: "SCORP-2026-4572",
    reportTitle: "gdoc · Casse auto · 26/11",
    rawText: GDOC_JADE,
    reportedAt: new Date("2026-11-26T23:33:00.000Z"),
    author: "Teshigawara",
    place: "Casse automobile",
    internalNote: "Convocation 28/11 22h, Miranda 22h04.",
  },
];

const NEW_MATTERS: NewMatterRa[] = [
  {
    clientName: "Coby STERLING",
    title: "GAV · Coby STERLING · 12/12",
    factsAt: new Date("2026-12-12T00:33:00.000Z"),
    openedAt: new Date("2026-12-12T00:33:00.000Z"),
    procedureHint: "GAV",
    status: MatterStatus.OPEN,
    reportTitle: "RAP-2026-0067 · hôpital · 12/12",
    rawText: RA_STERLING_HOSP,
    reportedAt: new Date("2026-12-12T00:33:00.000Z"),
    author: "Shawn Frost",
    place: "Hôpital / LSPD",
    chargeIds: [
      { id: "ART701_3_2", trialNotes: "Beretta + munitions. " + CHARGE_NOTE },
    ],
    internalNote: "2e intervention Sterling (distincte du DAB 07/12).",
  },
  {
    clientName: "Mike Johnson",
    title: "GAV · Mike Johnson · 06/12",
    factsAt: new Date("2026-12-06T23:30:00.000Z"),
    openedAt: new Date("2026-12-06T23:47:00.000Z"),
    procedureHint: "GAV",
    status: MatterStatus.OPEN,
    reportTitle: "RAP-2024-0060 · Paleto · 06/12",
    rawText: RA_MIKE_JOHNSON,
    reportedAt: new Date("2026-12-06T23:30:00.000Z"),
    author: "Camilo Garcia",
    place: "Paleto",
    chargeIds: [
      { id: "ART701_3_2", trialNotes: "Cat. B. " + CHARGE_NOTE },
      { id: "ART303", trialNotes: "Fusillade. " + CHARGE_NOTE },
    ],
    internalNote: "Dossier créé à l'import. Frère Alexis : dossier séparé (voir create-alexis-johnson-matter.ts).",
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
  if (!fallback) throw new Error("aucun utilisateur staff");
  return fallback.id;
}

async function addCharges(
  matterId: string,
  corpusKey: string,
  chargeIds: RaAttach["chargeIds"],
) {
  if (!chargeIds?.length) return;
  let order = await scorpDb.matterCharge.count({ where: { matterId } });
  for (const ch of chargeIds) {
    const inf = loadInfraction(ch.id, corpusKey);
    if (!inf) {
      console.warn(`   charge ignorée: ${ch.id}`);
      continue;
    }
    if (dryRun) continue;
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
}

async function attachRa(spec: RaAttach, staffId: string, corpusKey: string) {
  const matter = await scorpDb.matter.findUnique({
    where: { number: spec.matterNumber },
    select: { id: true, number: true, title: true },
  });
  if (!matter) {
    console.warn(`SKIP matter introuvable ${spec.matterNumber}`);
    return;
  }
  const exists = await scorpDb.policeReport.findFirst({
    where: { matterId: matter.id, title: spec.reportTitle },
    select: { id: true },
  });
  if (exists) {
    console.log(`SKIP RA déjà là ${matter.number} · ${spec.reportTitle}`);
    return;
  }
  console.log(`RA → ${matter.number} | ${spec.reportTitle}`);
  if (dryRun) return;

  const report = await scorpDb.policeReport.create({
    data: {
      matterId: matter.id,
      title: spec.reportTitle,
      rawText: spec.rawText,
      unit: spec.unit ?? "LSPD",
      author: spec.author ?? null,
      place: spec.place ?? null,
      reportedAt: spec.reportedAt,
      createdById: staffId,
    },
  });
  const structured = analyzePoliceReportV1(spec.rawText);
  await scorpDb.reportAnalysis.create({
    data: { reportId: report.id, structured: structured as object, published: false },
  });
  if (spec.internalNote) {
    await scorpDb.matterInternalNote.create({
      data: {
        matterId: matter.id,
        authorUserId: staffId,
        content: spec.internalNote,
        pinned: false,
      },
    });
  }
  await addCharges(matter.id, corpusKey, spec.chargeIds);
}

async function createMatterWithRa(
  spec: NewMatterRa,
  staffId: string,
  corpusKey: string,
  clientRecordId?: string,
) {
  let clientId = clientRecordId;
  if (!clientId) {
    const name = formatPersonName(spec.clientName);
    const client = await scorpDb.clientRecord.findFirst({
      where: { displayName: { equals: name, mode: "insensitive" } },
    });
    if (!client) {
      if (dryRun) {
        console.log(`NEW matter ${spec.title} (client ${name})`);
        return;
      }
      const created = await scorpDb.clientRecord.create({
        data: { displayName: name, createdById: staffId },
      });
      clientId = created.id;
    } else clientId = client.id;
  }

  const dup = await scorpDb.matter.findFirst({
    where: { title: spec.title },
    select: { number: true, id: true },
  });
  if (dup) {
    console.log(`SKIP matter existe ${dup.number}`);
    await attachRa(
      { matterNumber: dup.number, ...spec },
      staffId,
      corpusKey,
    );
    return;
  }

  console.log(`NEW ${spec.title}`);
  if (dryRun) return;

  const matterId = await scorpDb.$transaction(async (tx) => {
    const number = await allocateMatterNumber(tx, spec.openedAt);
    const matter = await tx.matter.create({
      data: {
        number,
        title: spec.title,
        type: "PENAL",
        clientRecordId: clientId!,
        origin: MatterOrigin.COMMIS_OFFICE,
        status: spec.status ?? MatterStatus.OPEN,
        procedureHint: spec.procedureHint ?? null,
        factsAt: spec.factsAt,
        openedAt: spec.openedAt,
        legalCorpusKey: corpusKey,
      },
    });
    await tx.matterAssignment.create({
      data: {
        matterId: matter.id,
        userId: staffId,
        role: AssignmentRole.LEAD,
        assignedById: staffId,
      },
    });
    return matter.id;
  });

  const m = await scorpDb.matter.findUnique({ where: { id: matterId }, select: { number: true } });
  if (m) {
    await attachRa({ matterNumber: m.number, ...spec }, staffId, corpusKey);
  }
}

async function main() {
  const staffId = await resolveStaffUserId();
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;
  console.log(dryRun ? "DRY-RUN" : "IMPORT", `corpus=${corpusKey}`);

  for (const a of ATTACH) {
    await attachRa(a, staffId, corpusKey);
  }

  const sterling = await scorpDb.matter.findUnique({
    where: { number: "SCORP-2026-4655" },
    select: { clientRecordId: true },
  });
  for (const n of NEW_MATTERS) {
  if (n.clientName === "Coby STERLING" && sterling?.clientRecordId) {
      await createMatterWithRa(n, staffId, corpusKey, sterling.clientRecordId);
    } else {
      await createMatterWithRa(n, staffId, corpusKey);
    }
  }

  console.log("Terminé.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());