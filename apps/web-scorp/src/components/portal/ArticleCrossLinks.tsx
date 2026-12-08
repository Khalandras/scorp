import Link from "next/link";
import { normalizeReferenceForMatch, parseLegalReference } from "@/lib/legal/legal-reference";
import {
  LEGAL_REF_SPLIT,
  buildRefSlugMap,
  loadLegalRefSlugMap,
} from "@/lib/legal/legal-ref-map";

export async function ArticleBodyWithCrossLinks({
  body,
  workKey,
  corpusKey,
  pinMatter,
}: {
  body: string;
  workKey: string;
  corpusKey: string;
  pinMatter?: string;
}) {
  const articles = await loadLegalRefSlugMap(corpusKey);
  const slugByRef = buildRefSlugMap(articles, workKey);

  const qs = new URLSearchParams();
  qs.set("corpus", corpusKey);
  if (pinMatter) qs.set("pinMatter", pinMatter);
  const pinQs = `?${qs.toString()}`;
  const parts = body.split(LEGAL_REF_SPLIT);

  return (
    <article className="prose prose-invert mt-8 max-w-none whitespace-pre-wrap text-sm leading-relaxed text-[var(--scorp-muted)]">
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
