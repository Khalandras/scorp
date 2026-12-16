import { escapeHtml } from "@/lib/legal/legal-ref-map";
import { highlightEscapedText } from "@/lib/legal/legal-search-highlight";

export function splitArticleParagraphs(body: string): string[] {
  const trimmed = body.trim();
  if (!trimmed) return [];
  const blocks = trimmed.split(/\n\s*\n/);
  if (blocks.length > 1) return blocks.map((b) => b.trim()).filter(Boolean);
  return trimmed.split(/\n/).map((l) => l.trim()).filter(Boolean);
}

export function estimateVisibleParagraphs(paragraphs: string[], maxLines = 35): number {
  let lines = 0;
  let count = 0;
  for (const p of paragraphs) {
    const plines = Math.max(1, Math.ceil(p.length / 72));
    if (lines + plines > maxLines && count > 0) break;
    lines += plines;
    count += 1;
  }
  return Math.max(1, count);
}

export function formatArticleBodyHtml(body: string, highlightTerms: string[]): string {
  const paragraphs = splitArticleParagraphs(body);
  const inner = paragraphs
    .map((p) => `<p class="code-article-p">${highlightEscapedText(escapeHtml(p), highlightTerms)}</p>`)
    .join("");
  return inner;
}

export function buildOfficialCitation(reference: string, title: string, body: string): string {
  const refLine = reference.trim();
  const titleLine = title.trim();
  return `Art. ${refLine} du Code pénal${titleLine ? ` : ${titleLine}` : ""} :\n${body.trim()}`;
}