import {
  parseArticleSections,
  sliceSectionBody,
} from "@/components/portal/code/code-article-sections";
import { CodeArticleBodySync } from "@/components/portal/code/CodeArticleBody";
import type { RefSlugMap } from "@/lib/legal/legal-ref-map";

export function CodeArticleContent({
  body,
  slugByRef,
  pinMatter,
  corpusKey,
}: {
  body: string;
  slugByRef: RefSlugMap;
  pinMatter?: string;
  corpusKey: string;
}) {
  const { sections, hasSections } = parseArticleSections(body);

  if (!hasSections) {
    return (
      <CodeArticleBodySync
        body={body}
        slugByRef={slugByRef}
        pinMatter={pinMatter}
        corpusKey={corpusKey}
      />
    );
  }

  return (
    <div className="portal-code-article-sections min-w-0">
      <details className="portal-card mb-4 p-3">
        <summary className="cursor-pointer text-sm text-[var(--scorp-gold)]">Sommaire</summary>
        <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="scorp-link text-[var(--scorp-muted)] hover:text-[var(--scorp-text)]">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </details>
      {sections.map((s) => (
        <section key={s.id} id={s.id} className="mb-8 scroll-mt-24">
          <CodeArticleBodySync
            body={sliceSectionBody(body, s)}
            slugByRef={slugByRef}
            pinMatter={pinMatter}
            corpusKey={corpusKey}
          />
        </section>
      ))}
    </div>
  );
}