/**
 * Import gdoc Noah LINDHOLM (Pacific) sur SCORP-2026-7114.
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/import-noah-lindholm-pacific-gdoc.ts
 */
import {
  MatterChargeProsecutionStatus,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { analyzePoliceReportV1 } from "../../apps/web-scorp/src/lib/legal/report-analyzer-v1.ts";
import { loadCorporaRegistry, repoRootDir } from "./load-corpora-registry.ts";

const MATTER = "SCORP-2026-7114";
const GDOC_ID = "1sKhUwuvNJFviP-UD0CPqz6lNFVsQcvj-OVcwgOQJb8o";
const GDOC_URL = `https://docs.google.com/document/d/${GDOC_ID}/edit`;
const REPORT_TITLE = "gdoc LSPD · Noah LINDHOLM · Pacific · Vespucci";
const CHARGE_NOTE = "Chef issu du gdoc LSPD Noah. Confirmation DOJ en attente.";
const PHONE_RP = "55502267";

const VICTIMS = [
  "Ashley Baker",
  "Jack Harlan",
  "Jade Voss",
  "Hugo Recaro",
  "John Wells",
  "Marcus Reyes",
  "Caleb Jefferson",
  "John Freeks",
  "Kenzo Morrow",
  "Catalina Valentina Cruz",
  "Livan Rivera Knox",
  "Adrian Castillo",
  "Aziel Maddox",
  "Marcus Mccall",
  "Paprika Blanca",
  "Vance Winchester",
];

const RAW = `DOSSIER D'ARRESTATION LSPD · Noah LINDHOLM
Source : ${GDOC_URL}

① Identité : LINDHOLM Noah · ID 966 · tél. ${PHONE_RP} · né 13/07/2002

② Procédure : arrestation 09/12/2026 00h20 · Miranda 00h28 · avocat demandé : Sinclair · bracelet non renseigné

③ Victimes (16) :
${VICTIMS.map((v, i) => `${i + 1}. ${v}`).join("\n")}

⑥ Rapport d'interpellation
1. Nature : soirée du 08/12/2026 ~22h45 braquage Pacific Bank · négociation ~1 h · fuite Primo
2. ADAM 24 Castillo (08) / Miller (24) · poursuite ~7 min · 3 feux · accident Vespucci Blvd
3. Chefs : complicité kidnapping ×16 · complicité braquage Pacific Bank · cat. B non autorisée (Beretta, série non renseignée)

Rédacteur : Kane O'Connor #59 · interpellateurs 08 / 24

Note date : narrative 08/12 Pacific vs épisode cabinet Pacific 01/12 à clarifier. Véhicule non recensé.`;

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
    select: { id: true, clientRecordId: true },
  });
  if (!matter) throw new Error("matter introuvable");

  if (matter.clientRecordId) {
    await scorpDb.clientRecord.update({
      where: { id: matter.clientRecordId },
      data: { phoneRp: PHONE_RP },
    });
  }

  const reportedAt = new Date("2026-12-09T00:20:00.000Z");

  let report = await scorpDb.policeReport.findFirst({
    where: { matterId: matter.id, title: REPORT_TITLE },
  });
  if (report) {
    await scorpDb.policeReport.update({
      where: { id: report.id },
      data: {
        rawText: RAW,
        unit: "Adam-24",
        author: "Kane O'Connor #59",
        place: "Vespucci Blvd / Pacific · 09/12",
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
        author: "Kane O'Connor #59",
        place: "Vespucci Blvd / Pacific · 09/12",
        reportedAt,
        createdById: userId,
      },
    });
    const structured = analyzePoliceReportV1(RAW);
    await scorpDb.reportAnalysis.create({
      data: { reportId: report.id, structured: structured as object, published: false },
    });
  }

  await scorpDb.matter.update({
    where: { id: matter.id },
    data: {
      procedureHint:
        "Pacific 01/12 (épisode) · RA Noah gdoc 09/12 Vespucci/Primo · avocat Sinclair · pas de bracelet (info RP). Gdoc : dates 08/12 vs 01/12 à clarifier.",
    },
  });

  await scorpDb.matterCharge.deleteMany({ where: { matterId: matter.id } });

  const charges: { id: string; qty?: number; trialNotes: string }[] = [
    { id: "ART403", trialNotes: "Braquage Pacific · complicité. " + CHARGE_NOTE },
    { id: "ART208", qty: 16, trialNotes: "Kidnapping · complicité ×16 (16 victimes gdoc). " + CHARGE_NOTE },
    { id: "ART701_3_2", trialNotes: "Beretta cat. B (série à confirmer). " + CHARGE_NOTE },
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

  console.log(`OK ${MATTER} · ${REPORT_TITLE}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());