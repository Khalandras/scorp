import fs from "node:fs";
import path from "node:path";
import { escapeHtml } from "@/lib/contracts/contract-signature-html";
import { defaultCorpusKey } from "@/lib/legal/legal-corpus-shared";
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

/** Alinéas choisis d'un article (« 149-1 Principe : … »), sans leur intitulé. */
function alineasToHtml(body: string, number: string, wanted: string[]): string {
  const texts = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const para of body.trim().split(/\n\s*\n/)) {
    const head = new RegExp(`^${number}-(\\d+)(?![\\d-])[^:]*:?\\s*`).exec(para.trim());
    if (head) {
      current = [];
      texts.set(head[1]!, current);
    }
    const rest = para.trim().slice(head?.[0].length ?? 0);
    if (rest) current?.push(rest);
  }
  return wanted
    .map((n) => {
      const text = texts.get(n)?.join(" ");
      if (!text) throw new Error(`legal_article_alinea_missing: ${number}-${n}`);
      return `<p><strong>${number}-${n}</strong> ${escapeHtml(text)}</p>`;
    })
    .join("");
}

const WORKS: Record<string, { workKey: string; prefix: string }> = {
  const: { workKey: "seven-constitution", prefix: "Const." },
  proc: { workKey: "seven-code-procedure-criminelle", prefix: "Proc." },
  penal: { workKey: "seven-code-penal-crimes-et-peines", prefix: "Code pénal" },
};

function findInCorpus(corpusKey: string, workKey: string, number: string): CorpusArticle | null {
  const hits = loadCorpusArticles().filter(
    (a) => a.workKey === workKey && a.reference === `Article ${number}`,
  );
  return hits.find((a) => a.corpusKey === corpusKey) ?? hits[0] ?? null;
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

  const [work = "", number = "", alineas = ""] = refToken.split(":");
  const source = WORKS[work];
  const hit = source ? findInCorpus(corpusKey, source.workKey, number) : null;
  if (source && hit) {
    return {
      ref: `${source.prefix} art. ${number}`,
      title: hit.title,
      bodyHtml: alineas
        ? alineasToHtml(hit.body, number, alineas.split(","))
        : bodyToHtml(hit.body),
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