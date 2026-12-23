#!/usr/bin/env npx tsx
/**
 * Télécharge les onglets Google Sheet pour chaque corpus (CSV + texte/).
 * Usage: npx tsx scripts/scorp-law/fetch-seven-legal-sources.ts [--corpus seven-wl-thomas]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  loadCorporaRegistry,
  resolveSourceDir,
  type CorpusRegistryEntry,
} from "./load-corpora-registry.ts";

function parseCsvRows(text: string): string[][] {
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
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim().length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell.length || row.length) {
    row.push(cell);
    if (row.some((x) => x.trim().length > 0)) rows.push(row);
  }
  return rows;
}

function pickTextCell(cells: string[]): string {
  const trimmed = cells.map((c) => c.trim());
  const nonEmpty = trimmed.filter((c) => c.length > 0);
  if (nonEmpty.length === 0) return "";
  if (nonEmpty.length === 1) return nonEmpty[0]!;
  const middle =
    trimmed.find((c, i) => i > 0 && i < trimmed.length - 1 && c.length > 0) ??
    nonEmpty.find((c) => c.length > 8) ??
    nonEmpty[nonEmpty.length - 1]!;
  return middle;
}

async function fetchSheetCsv(spreadsheetId: string, sheetTitle: string, gid: number): Promise<string> {
  const base = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv`;
  const url = `${base}&sheet=${encodeURIComponent(sheetTitle)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} sheet=${sheetTitle} gid=${gid} ${url}`);
  const body = await res.text();
  if (body.length < 20 || body.includes("<!DOCTYPE html")) {
    throw new Error(`Réponse invalide pour sheet=${sheetTitle} (auth ou onglet absent)`);
  }
  return body;
}

async function fetchCorpus(entry: CorpusRegistryEntry) {
  const metaPath = path.join(resolveSourceDir(entry.corpusKey), "meta/sheets.json");
  const meta = JSON.parse(readFileSync(metaPath, "utf8")) as {
    spreadsheet_id: string;
    sheets: { gid: number; slug: string; title: string }[];
  };

  if (meta.spreadsheet_id !== entry.spreadsheetId) {
    console.warn(
      `WARN ${entry.corpusKey}: sheets.json id ${meta.spreadsheet_id} != corpora ${entry.spreadsheetId}`,
    );
  }

  const root = resolveSourceDir(entry.corpusKey);
  const csvDir = path.join(root, "csv");
  const texteDir = path.join(root, "texte");
  mkdirSync(csvDir, { recursive: true });
  mkdirSync(texteDir, { recursive: true });

  const report: Record<string, { csvBytes: number; textLines: number; textSkipped?: boolean }> = {};
  let constitutionFingerprint: string | null = null;
  let badGidCount = 0;

  for (const sheet of meta.sheets) {
    const csvRaw = await fetchSheetCsv(entry.spreadsheetId, sheet.title, sheet.gid);
    writeFileSync(path.join(csvDir, `${sheet.slug}.csv`), csvRaw, "utf8");

    const rows = parseCsvRows(csvRaw);
    const textLines: string[] = [];
    for (const cells of rows) {
      const line = pickTextCell(cells);
      if (line.length > 0) textLines.push(line);
    }

    const textBody = `${textLines.join("\n")}\n`;
    const fingerprint = textBody.slice(0, 2500);

    if (sheet.slug === "constitution") {
      constitutionFingerprint = fingerprint;
    } else if (
      constitutionFingerprint &&
      fingerprint.length > 400 &&
      fingerprint === constitutionFingerprint
    ) {
      badGidCount++;
      report[sheet.slug] = {
        csvBytes: Buffer.byteLength(csvRaw, "utf8"),
        textLines: textLines.length,
        textSkipped: true,
      };
      console.error(
        `  ERREUR ${entry.corpusKey}/${sheet.slug}: contenu identique à constitution (gid ${sheet.gid} probablement faux), texte/ non écrit`,
      );
      continue;
    }

    writeFileSync(path.join(texteDir, `${sheet.slug}.txt`), textBody, "utf8");

    report[sheet.slug] = { csvBytes: Buffer.byteLength(csvRaw, "utf8"), textLines: textLines.length };
    console.log(`  ${sheet.slug}: ${textLines.length} lignes, ${report[sheet.slug]!.csvBytes} o CSV`);
  }

  if (badGidCount > 0) {
    throw new Error(
      `${entry.corpusKey}: ${badGidCount} onglet(s) avec contenu constitution (corriger gids dans meta/sheets.json)`,
    );
  }

  return report;
}

async function main() {
  const reg = loadCorporaRegistry();
  const only = process.argv.find((a, i) => process.argv[i - 1] === "--corpus");
  const targets = only
    ? reg.corpora.filter((c) => c.corpusKey === only)
    : reg.corpora;

  if (only && targets.length === 0) {
    console.error(`Corpus inconnu: ${only}`);
    process.exit(1);
  }

  for (const entry of targets) {
    console.log(`Fetch ${entry.corpusKey} (${entry.spreadsheetId})…`);
    const report = await fetchCorpus(entry);
    writeFileSync(
      path.join(resolveSourceDir(entry.corpusKey), "meta/fetch-report.json"),
      JSON.stringify({ fetchedAt: new Date().toISOString(), corpusKey: entry.corpusKey, sheets: report }, null, 2) +
        "\n",
    );
  }
  console.log("Fetch OK");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});