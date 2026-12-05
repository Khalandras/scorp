"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { facadeCode } from "@/content/facade";
import { workLabel } from "@/lib/legal/works";
import type { ArticleNeighbor } from "@/lib/legal/legal-article-neighbors";

export type AskSourceItem = {
  slug: string;
  reference: string;
  title: string;
  workKey: string;
  excerptHtml: string;
  bodyHtml: string;
  ficheHref: string;
  prev?: ArticleNeighbor;
  next?: ArticleNeighbor;
  prevHref?: string;
  nextHref?: string;
};

export function AskSourceAccordion({ items }: { items: AskSourceItem[] }) {
  const baseId = useId();
  const [openSlugs, setOpenSlugs] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
    if (!hash || !items.some((i) => i.slug === hash)) return;
    setOpenSlugs((prev) => new Set(prev).add(hash));
    requestAnimationFrame(() => {
      document.getElementById(`ask-source-${hash}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [items]);

  const toggle = (slug: string) => {
    setOpenSlugs((prev) => {
      const next = new Set(prev);
      const wasOpen = next.has(slug);
      if (wasOpen) next.delete(slug);
      else next.add(slug);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (!wasOpen) url.hash = slug;
        else if (next.size === 0) url.hash = "";
        window.history.replaceState(null, "", url.toString());
      }
      return next;
    });
  };

  if (items.length === 0) {
    return <p className="mt-4 text-sm text-[var(--scorp-muted)]">Aucun article pour cette requête.</p>;
  }

  return (
    <ul className="mt-4 space-y-4">
      {items.map((item, index) => {
        const open = openSlugs.has(item.slug);
        const panelId = `${baseId}-${item.slug}`;
        return (
          <li
            key={item.slug}
            id={`ask-source-${item.slug}`}
            className="portal-card scorp-card-lift overflow-hidden"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <button
              type="button"
              className="scorp-focus-ring flex w-full flex-wrap items-baseline gap-2 p-4 text-left text-sm"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => toggle(item.slug)}
            >
              <span className="text-[var(--scorp-gold)]">{item.reference}</span>
              <span className="text-[var(--scorp-text)]">{item.title}</span>
              <span className="text-xs text-[var(--scorp-muted)]">({workLabel(item.workKey)})</span>
              <span className="ml-auto text-xs text-[var(--scorp-muted)]">
                {open ? "Replier" : facadeCode.askExpandHint}
              </span>
            </button>
            {!open ? (
              <div
                className="border-t border-[var(--portal-border)] px-4 pb-4 pt-2 text-sm leading-relaxed text-[var(--scorp-muted)]"
                dangerouslySetInnerHTML={{ __html: item.excerptHtml }}
              />
            ) : null}
            <div className={`ask-accordion-body ${open ? "ask-accordion-body--open" : ""}`}>
              <div>
                <div id={panelId} className="border-t border-[var(--portal-border)] px-4 pb-4 pt-3">
                  <article
                    className="prose prose-invert max-w-none whitespace-pre-wrap text-sm leading-relaxed text-[var(--scorp-muted)]"
                    dangerouslySetInnerHTML={{ __html: item.bodyHtml }}
                  />
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--portal-border)] pt-4 text-sm">
                    {item.prev && item.prevHref ? (
                      <Link href={item.prevHref} className="scorp-link">
                        {facadeCode.askNeighborsPrev} {item.prev.reference}
                      </Link>
                    ) : (
                      <span />
                    )}
                    <Link href={item.ficheHref} className="scorp-btn-ghost px-3 py-1.5 text-xs">
                      {facadeCode.askOpenArticle}
                    </Link>
                    {item.next && item.nextHref ? (
                      <Link href={item.nextHref} className="scorp-link">
                        {item.next.reference} {facadeCode.askNeighborsNext}
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
