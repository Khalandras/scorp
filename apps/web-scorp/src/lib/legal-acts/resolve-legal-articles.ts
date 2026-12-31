import fs from "node:fs";
import path from "node:path";
import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import { defaultCorpusKey } from "@/lib/legal/legal-corpus-shared";
import { normalizeReferenceForMatch, parseLegalReference } from "@/lib/legal/legal-reference";
import { collectArticleRefsForAct } from "@/lib/legal-acts/legal-act-article-map";
import { legalActsContentRoot } from "@/lib/legal-acts/legal-act-paths";

export type ResolvedArticle = {
  ref: string;
  title: string;
  bodyHtml: string;
};

type CorpusArticle = {
  corpusKey?: string;
  reference: string;
  title: string;
  body: string;
  workKey?: string;
};

let corpusCache: CorpusArticle[] | null = null;

function corpusArticlesPath(): string {
  const roots = [
    path.join(process.cwd(), "content/scorp-law/legal/seven-wl/articles.json"),
    path.join(process.cwd(), "../../content/scorp-law/legal/seven-wl/articles.json"),
    path.join(process.cwd(), "../../../content/scorp-law/legal/seven-wl/articles.json"),
  ];
  for (const p of roots) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("articles.json introuvable");
}

function loadCorpusArticles(): CorpusArticle[] {
  if (corpusCache) return corpusCache;
  corpusCache = JSON.parse(fs.readFileSync(corpusArticlesPath(), "utf8")) as CorpusArticle[];
  return corpusCache;
}

function bodyToHtml(body: string): string {
  const escaped = escapeHtml(body.trim());
  return escaped
    .split(/\n\n+/)
    .map((p) => `<p>${p.replace(/\n/g, "<br/>")}</p>`)
    .join("");
}

function findInCorpus(corpusKey: string, refToken: string): CorpusArticle | null {
  const articles = loadCorpusArticles();
  const parsed = parseLegalReference(refToken);
  const norm = parsed ? normalizeReferenceForMatch(`Art. ${parsed}`) : normalizeReferenceForMatch(refToken);
  const preferred = articles.filter(
    (a) =>
      (!a.corpusKey || a.corpusKey === corpusKey) &&
      (normalizeReferenceForMatch(a.reference) === norm ||
        a.reference.toLowerCase().includes(refToken.toLowerCase())),
  );
  if (preferred.length > 0) return preferred[0]!;
  const fallback = articles.find((a) => normalizeReferenceForMatch(a.reference) === norm);
  return fallback ?? null;
}

function loadCivilStatic(slug: string): { title: string; body: string } | null {
  const root = legalActsContentRoot();
  const file = path.join(root, "civil", `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  const raw = fs.readFileSync(file, "utf8").trim();
  const lines = raw.split("\n");
  const title = lines[0]?.replace(/^#\s*/, "") ?? slug;
  const body = lines.slice(1).join("\n").trim();
  return { title, body };
}

function resolveOneRef(corpusKey: string, refToken: string): ResolvedArticle {
  if (refToken.startsWith("civil:")) {
    const slug = refToken.slice("civil:".length);
    const civil = loadCivilStatic(slug);
    if (civil) {
      return {
        ref: `Dispositions ${slug.replace(/-/g, " ")}`,
        title: civil.title,
        bodyHtml: bodyToHtml(civil.body),
      };
    }
    return {
      ref: refToken,
      title: "Texte civil (brouillon cabinet)",
      bodyHtml: "<p class='muted'>Extrait civil en cours d'intégration au corpus.</p>",
    };
  }

  const hit = findInCorpus(corpusKey, refToken);
  if (hit) {
    return {
      ref: hit.reference,
      title: hit.title,
      bodyHtml: bodyToHtml(hit.body),
    };
  }
  return {
    ref: refToken,
    title: "Référence non indexée",
    bodyHtml: `<p class="muted">Référence ${escapeHtml(refToken)} absente du corpus ${escapeHtml(corpusKey)}.</p>`,
  };
}

export function resolveLegalArticles(input: {
  corpusKey: string;
  actKey: string;
  activeModules: Record<string, boolean>;
}): ResolvedArticle[] {
  const refs = collectArticleRefsForAct(input.actKey, input.activeModules);
  return refs.map((r) => resolveOneRef(input.corpusKey || defaultCorpusKey(), r));
}

export function buildLegalBasisHtml(input: {
  corpusKey: string;
  actKey: string;
  activeModules: Record<string, boolean>;
}): string {
  const articles = resolveLegalArticles(input);
  if (articles.length === 0) {
    return "<p class='muted'>Fondements juridiques invoqués au corps de l'acte.</p>";
  }
  const blocks = articles.map(
    (a) =>
      `<div class="legal-ref"><p><strong>${escapeHtml(a.ref)}</strong> · ${escapeHtml(a.title)}</p>${a.bodyHtml}</div>`,
  );
  return `<div class="visa-block"><h2 class="visa-title">Visa des textes</h2>${blocks.join("")}</div>`;
}