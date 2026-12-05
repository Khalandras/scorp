/**
 * Corpus Seven WL (export Google Sheet) → articles.json pour seed portail.
 * Usage : npx tsx scripts/scorp-law/parse-seven-legal.ts
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "content/scorp-law/legal/seven-wl");
const SOURCE = path.join(ROOT, "source");
const META = path.join(SOURCE, "meta/sheets.json");

type ParsedArticle = {
  workKey: string;
  reference: string;
  slug: string;
  title: string;
  body: string;
  chapterPath?: string;
  sortOrder: number;
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function workKeyFromSheetSlug(sheetSlug: string): string {
  return `seven-${sheetSlug}`;
}

function dedupeSlugs(articles: ParsedArticle[]): ParsedArticle[] {
  const seen = new Map<string, number>();
  return articles.map((a) => {
    let slug = a.slug;
    const n = seen.get(slug) ?? 0;
    if (n > 0) slug = `${slug}-${n}`;
    seen.set(a.slug, n + 1);
    return { ...a, slug };
  });
}

function parseTextSheet(sheetSlug: string, text: string): ParsedArticle[] {
  const workKey = workKeyFromSheetSlug(sheetSlug);
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let chapterPath = sheetSlug;
  const articles: ParsedArticle[] = [];
  let current: ParsedArticle | null = null;
  let sortOrder = 0;

  const flush = () => {
    if (!current) return;
    current.body = current.body.trim();
    if (current.body.length < 8) {
      current = null;
      return;
    }
    articles.push(current);
    current = null;
  };

  const headerRe = /^(?:PARTIE|Partie|SECTION|Section)\s+[IVX\d]+/i;
  const sectionRe = /^Section\s+[A-Z]/i;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (current) current.body += "\n";
      continue;
    }
    if (headerRe.test(line) || sectionRe.test(line)) {
      chapterPath = line.slice(0, 120);
      continue;
    }

    const artMatch = line.match(/^Article\s+(\d+(?:-\d+)?)\s*[-:–]\s*(.*)$/i);
    if (artMatch) {
      flush();
      const refNum = artMatch[1]!;
      const titleTail = artMatch[2]?.trim() || `Article ${refNum}`;
      const reference = `Article ${refNum}`;
      const slug = slugify(`${sheetSlug}-${refNum}-${titleTail}`);
      current = {
        workKey,
        reference,
        slug,
        title: titleTail.length > 200 ? titleTail.slice(0, 200) : titleTail,
        body: "",
        chapterPath,
        sortOrder: sortOrder++,
      };
      continue;
    }

    const subMatch = line.match(/^(\d+(?:-\d+)+)\s+(.+)$/);
    if (subMatch && current) {
      current.body += `${line}\n`;
      continue;
    }

    if (current) {
      current.body += `${line}\n`;
    } else if (line.length > 40 && articles.length === 0 && !/^CODE\s/i.test(line)) {
      const reference = `Intro ${sortOrder + 1}`;
      articles.push({
        workKey,
        reference,
        slug: slugify(`${sheetSlug}-intro-${sortOrder}`),
        title: line.slice(0, 120),
        body: line,
        chapterPath,
        sortOrder: sortOrder++,
      });
    }
  }
  flush();
  return articles;
}

function parseCsvSheet(sheetSlug: string, csvRaw: string): ParsedArticle[] {
  const workKey = workKeyFromSheetSlug(sheetSlug);
  const lines = csvRaw.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  const articles: ParsedArticle[] = [];

  lines.forEach((line, index) => {
    const cells = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const nonEmpty = cells.filter((c) => c.length > 0);
    if (nonEmpty.length === 0) return;

    const title =
      nonEmpty.length >= 2
        ? nonEmpty.slice(1).find((c) => c.length > 3 && !/^\$/.test(c) && !/^\d{2}:\d{2}$/.test(c)) ??
          nonEmpty[1] ??
          nonEmpty[0]!
        : nonEmpty[0]!;

    const reference =
      sheetSlug === "liste-des-infractions" || sheetSlug === "infractions"
        ? title.slice(0, 80)
        : `Ligne ${index + 1}`;

    const body = nonEmpty.join(" · ");
    if (body.length < 4) return;

    articles.push({
      workKey,
      reference,
      slug: slugify(`${sheetSlug}-${reference}-${index}`),
      title: title.slice(0, 160),
      body,
      chapterPath: nonEmpty[0] !== title ? nonEmpty[0] : sheetSlug,
      sortOrder: index,
    });
  });

  return articles;
}

function loadSheetArticles(sheetSlug: string): ParsedArticle[] {
  const txtPath = path.join(SOURCE, "texte", `${sheetSlug}.txt`);
  const csvPath = path.join(SOURCE, "csv", `${sheetSlug}.csv`);

  const fromText = existsSync(txtPath) ? parseTextSheet(sheetSlug, readFileSync(txtPath, "utf8")) : [];
  const fromCsv = existsSync(csvPath) ? parseCsvSheet(sheetSlug, readFileSync(csvPath, "utf8")) : [];

  if (sheetSlug === "constitution" && fromText.length > 0) return fromText;
  if (fromText.length >= 15) return fromText;
  if (fromCsv.length > fromText.length) return fromCsv;
  return fromText.length > 0 ? fromText : fromCsv;
}

function main() {
  const meta = JSON.parse(readFileSync(META, "utf8")) as {
    sheets: { slug: string; title: string }[];
  };

  const all: ParsedArticle[] = [];
  const counts: Record<string, number> = {};

  for (const sheet of meta.sheets) {
    const slug = sheet.slug;
    if (slug === "copy-of-code-de-l-irs") continue;
    const batch = loadSheetArticles(slug);
    counts[workKeyFromSheetSlug(slug)] = batch.length;
    all.push(...batch);
  }

  const capped = all.map((a) => ({
    ...a,
    body: a.body.length > 12_000 ? `${a.body.slice(0, 12_000)}…` : a.body,
    title: a.title.length > 240 ? `${a.title.slice(0, 240)}…` : a.title,
  }));
  const deduped = dedupeSlugs(capped.filter((a) => a.body.trim().length >= 4));

  writeFileSync(path.join(ROOT, "articles.json"), JSON.stringify(deduped, null, 2) + "\n");
  writeFileSync(
    path.join(ROOT, "parse-report.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        source: "SAN ANDREAS CODES - SEVEN RP",
        total: deduped.length,
        byWorkKey: counts,
      },
      null,
      2,
    ) + "\n",
  );

  console.log("Parse Seven WL OK:", counts, "total", deduped.length);
}

main();