/**
 * Import contenu gdoc Cosmo WINCHESTER (Pacific) sur SCORP-2026-5709.
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-cosmo-pacific-gdoc.ts
 */
import {
  MatterChargeProsecutionStatus,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { analyzePoliceReportV1 } from "../../apps/web-scorp/src/lib/legal/report-analyzer-v1.ts";
import { loadCorporaRegistry, repoRootDir } from "./load-corpora-registry.ts";

const MATTER = "SCORP-2026-5709";
const REPORT_TITLE = "Rapport d'interpellation · gdoc · Cosmo WINCHESTER";
const CHARGE_NOTE = "Chef issu du gdoc LSPD Cosmo. Confirmation DOJ en attente.";

const RAW = `DOSSIER D'ARRESTATION LSPD · Cosmo WINCHESTER
Source : gdoc 18xyANc9Thkd_ItThp9XO8JVkukBuDHvtMTwCXFdsRag · Pacific Bank · 01/12/2026

2. Déroulement des faits

Après une phase de négociation, les suspects prennent la fuite. Poursuite à grande vitesse avec l'unité ADAM 24 (agents matricules 08 et 24).
Durée environ 7 minutes. Le véhicule des fuyards (type Primo) commet des manœuvres dangereuses dont trois feux rouges grillés.
Perte de contrôle sur le boulevard Vespucci, collision avec une unité LSPD, fin de course.
Felony stop : armes de service sorties (Glock 17, MP5). Agent 08 sécurise côté conducteur, rédacteur côté passager.
Après deux sommations, les occupants obéissent et sortent du véhicule. EMS demandés après l'accident.

3. Chefs d'inculpation retenus (rapport d'interpellation)

- Refus d'obtempérer
- Braquage de banque · complicité (Pacific Bank, épisode 01/12)
- Kidnapping · complicité ×16
- Exhibition d'arme à feu
- Acquisition non réglementaire d'une arme à feu de catégorie B

4. Conclusion

(Section non fournie dans l'extrait.)

Lien cabinet : co-accusés Flint 1819, Mercer 6248, Lindholm 7114. Pas de bracelet électronique (Cosmo).
Note : le RA Flint cite un Sultan noir · écart Primo / Sultan à clarifier avec le LSPD si besoin.`;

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

async function main() {
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;
  const userId = await staffId();
  const matter = await scorpDb.matter.findUnique({
    where: { number: MATTER },
    select: { id: true },
  });
  if (!matter) throw new Error("matter introuvable");

  const reportedAt = new Date("2026-12-01T23:30:00.000Z");

  let report = await scorpDb.policeReport.findFirst({
    where: { matterId: matter.id, title: REPORT_TITLE },
  });
  if (report) {
    await scorpDb.policeReport.update({
      where: { id: report.id },
      data: {
        rawText: RAW,
        unit: "Adam-24",
        author: "Agents 08 / 24",
        place: "Vespucci Blvd / Pacific · 01/12",
        reportedAt,
      },
    });
  } else {
    report = await scorpDb.policeReport.create({
      data: {
        matterId: matter.id,
        title: REPORT_TITLE,
        rawText: RAW,
        unit: "Adam-24",
        author: "Agents 08 / 24",
        place: "Vespucci Blvd / Pacific · 01/12",
        reportedAt,
        createdById: userId,
      },
    });
    const structured = analyzePoliceReportV1(RAW);
    await scorpDb.reportAnalysis.create({
      data: { reportId: report.id, structured: structured as object, published: false },
    });
  }

  await scorpDb.matterCharge.deleteMany({ where: { matterId: matter.id } });

  const charges: { id: string; qty?: number; trialNotes: string }[] = [
    { id: "ART301", trialNotes: "Refus d'obtempérer · poursuite. " + CHARGE_NOTE },
    {
      id: "ART403",
      trialNotes: "Braquage banque Pacific · complicité. Aggravante Pacific à confirmer au procès. " + CHARGE_NOTE,
    },
    { id: "ART208", qty: 16, trialNotes: "Kidnapping · complicité ×16 (libellé gdoc). " + CHARGE_NOTE },
    { id: "ART705", trialNotes: "Exhibition arme · felony stop. " + CHARGE_NOTE },
    { id: "ART701_3_2", trialNotes: "Catégorie B. " + CHARGE_NOTE },
  ];

  let sortOrder = 0;
  for (const ch of charges) {
    const inf = loadInfraction(ch.id, corpusKey);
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
        qty: ch.qty ?? 1,
        prosecutionStatus: MatterChargeProsecutionStatus.ARRESTED,
        trialNotes: ch.trialNotes,
      },
    });
  }

  console.log(`OK ${MATTER} · ${REPORT_TITLE} · ${charges.length} chefs`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());