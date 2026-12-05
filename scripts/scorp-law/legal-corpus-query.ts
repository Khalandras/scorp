#!/usr/bin/env npx tsx
/**
 * Consultation locale du corpus Seven WL (sans LLM, sans réseau).
 * Usage:
 *   npx tsx scripts/scorp-law/legal-corpus-query.ts ref "Article 100"
 *   npx tsx scripts/scorp-law/legal-corpus-query.ts q procureur --limit 8
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseLegalReference, normalizeReferenceForMatch } from "../../apps/web-scorp/src/lib/legal/legal-reference";

const CORPUS = resolve(
  import.meta.dirname,
  "../../content/scorp-law/legal/seven-wl/articles.json",
);

type Article = {
  reference: string;
  slug: string;
  title: string;
  body: string;
  chapterPath: string;
  sortOrder: number;
  workKey: string;
};

const WORK_LABEL: Record<string, string> = {
  "penal-procedure-2021": "Code pénal (procédure)",
  "peines-2021": "Livre des peines",
  "civil-2021": "Code civil",
  "route-2021": "Code de la route",
  "constitution-us-2021": "Constitution US",
  "constitution-equiv-2021": "Table d'équivalence",
};

function load(): Article[] {
  return JSON.parse(readFileSync(CORPUS, "utf8")) as Article[];
}

function formatHit(a: Article, bodyMax = 1200): string {
  const work = WORK_LABEL[a.workKey] ?? a.workKey;
  let body = a.body.replace(/\s+/g, " ").trim();
  if (body.length > bodyMax) body = `${body.slice(0, bodyMax)}…`;
  return [
    `reference: ${a.reference}`,
    `title: ${a.title}`,
    `work: ${work}`,
    `slug: ${a.slug}`,
    `chapter: ${a.chapterPath}`,
    `body: ${body}`,
  ].join("\n");
}

function byRef(articles: Article[], refArg: string): void {
  const parsed = parseLegalReference(refArg) ?? refArg.trim();
  const norm = normalizeReferenceForMatch(`Art. ${parsed}`);
  const hits = articles.filter((a) => normalizeReferenceForMatch(a.reference) === norm);
  if (hits.length === 0) {
    console.error(`Aucun article pour la référence « ${refArg} » (${hits.length} sur ${norm}).`);
    process.exit(1);
  }
  for (const a of hits) {
    console.log("---");
    console.log(formatHit(a, 8000));
  }
}

function bySlug(articles: Article[], slug: string): void {
  const a = articles.find((x) => x.slug === slug);
  if (!a) {
    console.error(`Slug inconnu : ${slug}`);
    process.exit(1);
  }
  console.log(formatHit(a, 8000));
}

function byQuery(articles: Article[], q: string, limit: number): void {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const scored = articles
    .map((a) => {
      const hay = `${a.reference} ${a.title} ${a.body} ${a.chapterPath}`.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (hay.includes(t)) score += 1;
      }
      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || x.a.sortOrder - y.a.sortOrder)
    .slice(0, limit);
  if (scored.length === 0) {
    console.error(`Aucun résultat pour « ${q} ».`);
    process.exit(1);
  }
  for (const { a } of scored) {
    console.log("---");
    console.log(formatHit(a, 900));
  }
}

function usage(): never {
  console.error(`Usage:
  ref <Art. 2.1.2 ou 2.1.2>
  slug <slug article>
  q <mots-clés> [--limit N]`);
  process.exit(1);
}

const argv = process.argv.slice(2);
if (argv.length < 2) usage();

const cmd = argv[0];
const articles = load();

if (cmd === "ref") byRef(articles, argv[1]);
else if (cmd === "slug") bySlug(articles, argv[1]);
else if (cmd === "q") {
  let limit = 8;
  let qParts = argv.slice(1);
  const li = qParts.indexOf("--limit");
  if (li >= 0) {
    limit = Number(qParts[li + 1] ?? 8);
    qParts = qParts.slice(0, li);
  }
  byQuery(articles, qParts.join(" "), limit);
} else usage();
