/**
 * Parse exports Google Sheet (texte/ + csv/) vers articles portail.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export type ParsedLegalArticle = {
  corpusKey: string;
  workKey: string;
  reference: string;
  slug: string;
  title: string;
  body: string;
  chapterPath?: string;
  sortOrder: number;
};

const ARTICLE_HEADER_RE = /^Article\s+(\d+(?:-\d+)?)\s*[-:\u2013\u2014]\s*(.*)$/i;
const CHAPTER_HEADER_RE =
  /^(?:(?:PARTIE|Partie|SECTION|Section)\s+[IVX\d]+|TITRE\s+[IVX\d]+|PRÉAMBULE|PREAMBULE)/i;
const SECTION_LINE_RE = /^Section\s+[A-Z]/i;

export function slugifyLegal(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function workKeyFromSheetSlug(sheetSlug: string): string {
  return `seven-${sheetSlug}`;
}

export function dedupeLegalSlugs(articles: ParsedLegalArticle[]): ParsedLegalArticle[] {
  const seen = new Map<string, number>();
  return articles.map((a) => {
    let slug = a.slug;
    const n = seen.get(slug) ?? 0;
    if (n > 0) slug = `${slug}-${n}`;
    seen.set(a.slug, n + 1);
    return { ...a, slug };
  });
}

export function parseTextSheet(
  corpusKey: string,
  sheetSlug: string,
  text: string,
): ParsedLegalArticle[] {
  const workKey = workKeyFromSheetSlug(sheetSlug);
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let chapterPath = sheetSlug;
  const articles: ParsedLegalArticle[] = [];
  let current: ParsedLegalArticle | null = null;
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

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (current) current.body += "\n";
      continue;
    }
    if (CHAPTER_HEADER_RE.test(line) || SECTION_LINE_RE.test(line)) {
      chapterPath = line.slice(0, 120);
      continue;
    }

    const artMatch = line.match(ARTICLE_HEADER_RE);
    if (artMatch) {
      flush();
      const refNum = artMatch[1]!;
      const titleTail = artMatch[2]?.trim() || `Article ${refNum}`;
      const reference = `Article ${refNum}`;
      const slug = slugifyLegal(`${sheetSlug}-${refNum}-${titleTail}`);
      current = {
        corpusKey,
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
        corpusKey,
        workKey,
        reference,
        slug: slugifyLegal(`${sheetSlug}-intro-${sortOrder}`),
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

function parseCsvSheet(corpusKey: string, sheetSlug: string, csvRaw: string): ParsedLegalArticle[] {
  const workKey = workKeyFromSheetSlug(sheetSlug);
  const lines = csvRaw.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  const articles: ParsedLegalArticle[] = [];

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
      corpusKey,
      workKey,
      reference,
      slug: slugifyLegal(`${sheetSlug}-${reference}-${index}`),
      title: title.slice(0, 160),
      body,
      chapterPath: nonEmpty[0] !== title ? nonEmpty[0] : sheetSlug,
      sortOrder: index,
    });
  });

  return articles;
}

function loadSheetArticles(sourceDir: string, corpusKey: string, sheetSlug: string): ParsedLegalArticle[] {
  const txtPath = path.join(sourceDir, "texte", `${sheetSlug}.txt`);
  const csvPath = path.join(sourceDir, "csv", `${sheetSlug}.csv`);

  const fromText = existsSync(txtPath) ? parseTextSheet(corpusKey, sheetSlug, readFileSync(txtPath, "utf8")) : [];
  const fromCsv = existsSync(csvPath) ? parseCsvSheet(corpusKey, sheetSlug, readFileSync(csvPath, "utf8")) : [];

  if (sheetSlug === "constitution" && fromText.length > 0) return fromText;
  if (fromText.length >= 15) return fromText;
  if (fromCsv.length > fromText.length) return fromCsv;
  return fromText.length > 0 ? fromText : fromCsv;
}

export function parseCorpusFromSourceDir(sourceDir: string, corpusKey: string): {
  articles: ParsedLegalArticle[];
  byWorkKey: Record<string, number>;
} {
  const metaPath = path.join(sourceDir, "meta/sheets.json");
  const meta = JSON.parse(readFileSync(metaPath, "utf8")) as {
    sheets: { slug: string; title: string }[];
  };

  const all: ParsedLegalArticle[] = [];
  const counts: Record<string, number> = {};

  for (const sheet of meta.sheets) {
    const slug = sheet.slug;
    if (slug === "copy-of-code-de-l-irs") continue;
    const batch = loadSheetArticles(sourceDir, corpusKey, slug);
    counts[workKeyFromSheetSlug(slug)] = batch.length;
    all.push(...batch);
  }

  const capped = all.map((a) => ({
    ...a,
    body: a.body.length > 12_000 ? `${a.body.slice(0, 12_000)}…` : a.body,
    title: a.title.length > 240 ? `${a.title.slice(0, 240)}…` : a.title,
  }));
  const deduped = dedupeLegalSlugs(capped.filter((a) => a.body.trim().length >= 4));

  return { articles: deduped, byWorkKey: counts };
}