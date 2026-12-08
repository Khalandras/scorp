#!/usr/bin/env npx tsx
/**
 * Génère content/scorp-law/sentence-seven/{corpusKey}/*.json depuis les CSV Seven WL.
 * Usage: npx tsx scripts/scorp-law/import-seven-sentence-corpus.ts [--corpus seven-wl-legacy]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getCorpusEntry, loadCorporaRegistry, resolveSourceDir } from "./load-corpora-registry.ts";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT_ROOT = path.join(REPO, "content/scorp-law/sentence-seven");

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') inQuotes = false;
      else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some((x) => x.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell.length || row.length) {
    row.push(cell.trim());
    if (row.some((x) => x.length > 0)) rows.push(row);
  }
  return rows;
}

function parseMoney(raw: string): number {
  const n = raw.replace(/[^\d]/g, "");
  return n ? Number(n) : 0;
}

function parseMinutesFromPeine(peineBase: string): number {
  const m = peineBase.trim();
  if (!m || m === "-" || m === "0") return 0;
  const num = Number(m.replace(/[^\d.]/g, ""));
  return Number.isFinite(num) ? Math.round(num) : 0;
}

function importOne(corpusKey: string) {
  const entry = getCorpusEntry(corpusKey);
  const SRC = path.join(resolveSourceDir(corpusKey), "csv");
  const OUT = path.join(OUT_ROOT, corpusKey);

  const infractionsRows = parseCsv(fs.readFileSync(path.join(SRC, "infractions.csv"), "utf8"));
  const header = infractionsRows[0]!;
  const infractions = infractionsRows.slice(1).map((cols) => {
    const rec: Record<string, string> = {};
    header.forEach((h, i) => {
      rec[h] = cols[i] ?? "";
    });
    return {
      id: rec.ID_INFRACTION,
      article: rec.ARTICLE,
      label: rec.CHEF_ACCUSATION,
      category: rec.CATEGORIE,
      fineBase: parseMoney(rec.AMENDE_BASE),
      custodyMinutesBase: parseMinutesFromPeine(rec.PEINE_BASE_MINUTES),
      specialNote: rec.SPECIAL_BASE?.trim() || undefined,
    };
  });

  const agRows = parseCsv(fs.readFileSync(path.join(SRC, "aggravantes.csv"), "utf8"));
  const agHeader = agRows[0]!;
  const aggravantsFlat = agRows.slice(1).map((cols) => {
    const rec: Record<string, string> = {};
    agHeader.forEach((h, i) => {
      rec[h] = cols[i] ?? "";
    });
    const slug = rec.CIRCONSTANCE_AGGRAVANTE.slice(0, 80).replace(/\s+/g, "_");
    return {
      id: `${rec.ID_INFRACTION}::${slug}`,
      infractionId: rec.ID_INFRACTION,
      article: rec.ARTICLE,
      label: rec.CIRCONSTANCE_AGGRAVANTE,
      fineExtra: parseMoney(rec.AMENDE_SUPPLEMENTAIRE),
      custodyMinutesExtra: parseMinutesFromPeine(rec.PEINE_SUPPLEMENTAIRE_MINUTES),
      specialNote: (cols[5] ?? "").trim() || undefined,
    };
  });

  const byInfraction: Record<string, typeof aggravantsFlat> = {};
  for (const a of aggravantsFlat) {
    if (!a.infractionId) continue;
    if (!byInfraction[a.infractionId]) byInfraction[a.infractionId] = [];
    byInfraction[a.infractionId].push(a);
  }

  const infractionsWithAg = infractions.filter((i) => i.id).map((i) => ({
    ...i,
    aggravants: byInfraction[i.id] ?? [],
  }));

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "infractions.json"), JSON.stringify(infractionsWithAg, null, 2) + "\n");
  fs.writeFileSync(path.join(OUT, "aggravants.json"), JSON.stringify(aggravantsFlat, null, 2) + "\n");
  fs.writeFileSync(
    path.join(OUT, "meta.json"),
    JSON.stringify(
      {
        corpusKey,
        spreadsheetId: entry.spreadsheetId,
        importedAt: new Date().toISOString().slice(0, 10),
        infractionCount: infractionsWithAg.length,
        aggravantCount: aggravantsFlat.length,
        tierMultipliers: {
          min1: 0.2,
          min2: 0.4,
          nominal: 0.6,
          aggravated: 0.8,
          maximal: 1,
        },
      },
      null,
      2,
    ) + "\n",
  );

  console.log(`OK ${corpusKey}: ${infractionsWithAg.length} infractions → ${OUT}`);
}

function main() {
  const reg = loadCorporaRegistry();
  const only = process.argv.find((a, i) => process.argv[i - 1] === "--corpus");
  const targets = only ? reg.corpora.filter((c) => c.corpusKey === only) : reg.corpora;
  for (const c of targets) importOne(c.corpusKey);
}

main();