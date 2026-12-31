import Link from "next/link";
import { normalizeReferenceForMatch, parseLegalReference } from "@/lib/legal/legal-reference";
import {
  LEGAL_REF_SPLIT,
  buildRefSlugMap,
  loadLegalRefSlugMapCached,
  type RefSlugMap,
} from "@/lib/legal/legal-ref-map";

function articleLinkQs(pinMatter?: string, corpusKey?: string): string {
  const p = new URLSearchParams();
  if (corpusKey) p.set("corpus", corpusKey);
  if (pinMatter) p.set("pinMatter", pinMatter);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function CodeArticleBodySync({
  body,
  slugByRef,
  pinMatter,
  corpusKey,
}: {
  body: string;
  slugByRef: RefSlugMap;
  pinMatter?: string;
  corpusKey?: string;
}) {
  const pinQs = articleLinkQs(pinMatter, corpusKey);
  const parts = body.split(LEGAL_REF_SPLIT);

  return (
    <article className="prose prose-invert mt-4 max-w-none whitespace-pre-wrap text-sm leading-relaxed text-[var(--scorp-muted)]">
      {parts.map((part, i) => {
        const ref = parseLegalReference(part);
        if (ref) {
          const core = normalizeReferenceForMatch(ref);
          const slug = slugByRef.get(core);
          if (slug) {
            return (
              <Link
                key={`${i}-${ref}`}
                href={`/portal/code/article/${slug}${pinQs}`}
                className="scorp-link text-[var(--scorp-gold)]"
              >
                {part}
              </Link>
            );
          }
        }
        return <span key={i}>{part}</span>;
      })}
    </article>
  );
}

export async function CodeArticleBody({
  body,
  workKey,
  pinMatter,
  corpusKey,
}: {
  body: string;
  workKey: string;
  pinMatter?: string;
  corpusKey?: string;
}) {
  const articles = await loadLegalRefSlugMapCached();
  const slugByRef = buildRefSlugMap(articles, workKey);
  return (
    <CodeArticleBodySync body={body} slugByRef={slugByRef} pinMatter={pinMatter} corpusKey={corpusKey} />
  );
}