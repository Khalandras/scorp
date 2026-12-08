import { normalizeReferenceForMatch, parseLegalReference } from "@/lib/legal/legal-reference";
import { scorpDb } from "@khalandras/db-scorp";

export const LEGAL_REF_SPLIT = /(\b(?:art\.?|Art\.?)\s*\d+(?:\.\d+)*\b)/gi;

export type RefSlugMap = Map<string, string>;

export async function loadLegalRefSlugMap(corpusKey: string): Promise<
  { slug: string; reference: string; workKey: string }[]
> {
  return scorpDb.legalArticle.findMany({
    where: { corpusKey },
    select: { slug: true, reference: true, workKey: true },
  });
}

export function buildRefSlugMap(
  articles: { slug: string; reference: string; workKey: string }[],
  preferWorkKey?: string,
): RefSlugMap {
  const slugByRef = new Map<string, string>();
  for (const a of articles) {
    const core = normalizeReferenceForMatch(a.reference);
    if (!core) continue;
    const existing = slugByRef.get(core);
    if (!existing || a.workKey === preferWorkKey) slugByRef.set(core, a.slug);
  }
  return slugByRef;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildArticleHref(slug: string, extraQs?: string): string {
  return `/portal/code/article/${slug}${extraQs ? (extraQs.startsWith("?") ? extraQs : `?${extraQs}`) : ""}`;
}

export function bodyWithCrossRefLinksHtml(
  body: string,
  workKey: string,
  slugByRef: RefSlugMap,
  extraQs?: string,
): string {
  const parts = body.split(LEGAL_REF_SPLIT);
  let html = "";
  for (const part of parts) {
    if (!part) continue;
    const ref = parseLegalReference(part);
    if (ref) {
      const core = normalizeReferenceForMatch(ref);
      const slug = slugByRef.get(core);
      if (slug) {
        const href = buildArticleHref(slug, extraQs);
        html += `<a href="${escapeHtml(href)}" class="scorp-link text-[var(--scorp-gold)]">${escapeHtml(part)}</a>`;
        continue;
      }
    }
    html += escapeHtml(part);
  }
  return html;
}
