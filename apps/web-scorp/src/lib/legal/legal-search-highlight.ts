import { escapeHtml } from "@/lib/legal/legal-ref-map";

export function highlightEscapedText(escaped: string, terms: string[]): string {
  let out = escaped;
  for (const t of terms.sort((a, b) => b.length - a.length)) {
    if (t.length < 3) continue;
    const needle = escapeHtml(t);
    const re = new RegExp(`(${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    out = out.replace(re, "<mark>$1</mark>");
  }
  return out;
}

export function highlightExcerpt(excerpt: string, terms: string[]): string {
  return highlightEscapedText(escapeHtml(excerpt), terms);
}

export function highlightSafeHtml(html: string, terms: string[]): string {
  const parts = html.split(/(<[^>]+>)/g);
  return parts.map((part) => (part.startsWith("<") ? part : highlightEscapedText(part, terms))).join("");
}