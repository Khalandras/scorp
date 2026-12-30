"use client";

import { useState, type ReactNode } from "react";
import { parseArticleSections, sliceSectionBody } from "@/components/portal/code/code-article-sections";

export function CodeArticleSections({
  body,
  children,
}: {
  body: string;
  children: (sectionBody: string) => ReactNode;
}) {
  const { sections, hasSections } = parseArticleSections(body);
  const [tocOpen, setTocOpen] = useState(false);

  if (!hasSections) {
    return <>{children(body)}</>;
  }

  return (
    <div className="portal-code-article-sections min-w-0">
      <div className="portal-card mb-4 p-3">
        <button
          type="button"
          className="scorp-focus-ring flex w-full items-center justify-between text-left text-sm text-[var(--scorp-gold)]"
          onClick={() => setTocOpen((v) => !v)}
          aria-expanded={tocOpen}
        >
          Sommaire
          <span className="text-xs text-[var(--scorp-muted)]">{tocOpen ? "Replier" : "Déplier"}</span>
        </button>
        {tocOpen ? (
          <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="scorp-link text-[var(--scorp-muted)] hover:text-[var(--scorp-text)]">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {sections.map((s) => (
        <section key={s.id} id={s.id} className="mb-8 scroll-mt-24">
          {children(sliceSectionBody(body, s))}
        </section>
      ))}
    </div>
  );
}