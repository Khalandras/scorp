import { LEGAL_WORKS } from "@/lib/legal/works";

export type EditorialArticleRow = {
  title: string;
  reference: string;
  body?: string;
};

const TECH_REF = /^(Ligne\s+\d+|Intro\s+\d+)/i;
const CREATED_BY = /créé par/i;

export function isTechnicalImportRow(row: EditorialArticleRow): boolean {
  if (TECH_REF.test(row.reference.trim()) || TECH_REF.test(row.title.trim())) return true;
  const hay = `${row.title} ${row.body ?? ""}`;
  return CREATED_BY.test(hay);
}

export function browseBodyExcerpt(body: string, maxLen = 280): string {
  const flat = body.replace(/\s+/g, " ").trim();
  if (!flat) return "";
  const cut = flat.slice(0, maxLen);
  if (flat.length <= maxLen) return cut;
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 120 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

export type ArticleDisplayTag = { label: string; variant: "gold" | "emerald" | "muted" };

const TAG_RULES: { pattern: RegExp; label: string }[] = [
  { pattern: /récidive/i, label: "Récidive légale" },
  { pattern: /légitime\s+défense|legitime\s+defense/i, label: "Légitime défense" },
  { pattern: /élément\s+moral|element\s+moral/i, label: "Élément moral" },
  { pattern: /circonstances?\s+aggravantes?/i, label: "Circonstances aggravantes" },
  { pattern: /perquisition/i, label: "Perquisition" },
  { pattern: /mandat/i, label: "Mandat" },
];

export function inferArticleTags(
  title: string,
  body: string,
  workKey: string,
  reference: string,
): ArticleDisplayTag[] {
  const tags: ArticleDisplayTag[] = [
    { label: `${workShortBadge(workKey)} · ${shortReference(reference)}`, variant: "gold" },
    { label: "Corpus Seven WL", variant: "muted" },
  ];
  const hay = `${title}\n${body}`;
  for (const rule of TAG_RULES) {
    if (rule.pattern.test(hay)) {
      tags.push({ label: rule.label, variant: "emerald" });
      if (tags.filter((t) => t.variant === "emerald").length >= 2) break;
    }
  }
  if (!tags.some((t) => t.variant === "emerald")) {
    tags.splice(1, 0, { label: "Actif", variant: "emerald" });
  }
  return tags;
}

function workShortBadge(workKey: string): string {
  const w = LEGAL_WORKS.find((x) => x.key === workKey);
  if (w) return w.short;
  return "Code";
}

function shortReference(reference: string): string {
  const m = reference.match(/Art(?:icle)?\.?\s*(\d+(?:-\d+)?)/i);
  if (m) return `Art. ${m[1]}`;
  return reference.length > 24 ? `${reference.slice(0, 22)}…` : reference;
}

/** Clause Prisma pour exclure les lignes techniques (pagination cohérente). */
export function editorialPrismaFilters(showRaw: boolean) {
  if (showRaw) return [];
  return [
    { NOT: { reference: { startsWith: "Ligne ", mode: "insensitive" as const } } },
    { NOT: { reference: { startsWith: "Intro ", mode: "insensitive" as const } } },
    { NOT: { title: { startsWith: "Ligne ", mode: "insensitive" as const } } },
    { NOT: { title: { contains: "Créé par", mode: "insensitive" as const } } },
    { NOT: { body: { contains: "Créé par", mode: "insensitive" as const } } },
  ];
}

export function normalizeChapterLabel(chapterPath: string): string {
  const t = chapterPath.trim();
  if (/^(PARTIE|SECTION|TITRE|CHAPITRE)\b/i.test(t)) return t.toUpperCase();
  return t.length > 80 ? `${t.slice(0, 78)}…` : t;
}