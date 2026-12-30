"use client";

import Link from "next/link";
import { useState } from "react";
import type { ChapterTreeGroup } from "@/components/portal/code/code-chapter-nav";

export function CodeChapterNav({
  chapters,
  activeChapter,
  baseQs,
  pinQs = "",
}: {
  chapters: ChapterTreeGroup[];
  activeChapter?: string;
  baseQs: string;
  pinQs?: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openChapters, setOpenChapters] = useState<Set<string>>(() => {
    if (activeChapter) return new Set([activeChapter]);
    return chapters.length > 0 ? new Set([chapters[0]!.chapterPath]) : new Set();
  });

  const toggleChapter = (path: string) => {
    setOpenChapters((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const list = (
    <nav aria-label="Chapitres" className="portal-code-chapter-nav-panel min-w-0">
      <p className="portal-code-section-label mb-3">Chapitres</p>
      <ul className="space-y-1 text-xs">
        <li>
          <Link
            href={`/portal/code?${baseQs}`}
            className={`portal-code-chapter-nav__link block rounded px-2 py-1.5 ${
              !activeChapter ? "portal-code-chapter-nav__item--active" : ""
            }`}
          >
            Tout l&apos;ouvrage
          </Link>
        </li>
        {chapters.map((ch) => {
          const chapterActive = activeChapter === ch.chapterPath;
          const expanded = openChapters.has(ch.chapterPath);
          const filterParams = new URLSearchParams(baseQs);
          filterParams.set("chapter", ch.chapterPath);
          const chapterHref = `/portal/code?${filterParams.toString()}`;

          return (
            <li key={ch.chapterPath} className="min-w-0">
              <div
                className={`flex items-start gap-1 rounded px-1 py-0.5 ${
                  chapterActive ? "portal-code-chapter-nav__item--active" : ""
                }`}
              >
                <button
                  type="button"
                  className="scorp-focus-ring shrink-0 px-1 py-1.5 text-[10px] text-[var(--scorp-muted)]"
                  aria-expanded={expanded}
                  onClick={() => toggleChapter(ch.chapterPath)}
                >
                  {expanded ? "▾" : "▸"}
                </button>
                <Link href={chapterHref} className="portal-code-chapter-nav__link min-w-0 flex-1 py-1.5">
                  <span className="line-clamp-2 text-left">{ch.label}</span>
                  <span className="ml-1 tabular-nums text-[10px] opacity-70">({ch.count})</span>
                </Link>
              </div>
              {expanded && ch.articles.length > 0 ? (
                <ul className="mb-1 ml-5 space-y-0.5 border-l border-[color-mix(in_srgb,var(--portal-code-emerald)_35%,transparent)] pl-2">
                  {ch.articles.map((a) => (
                    <li key={a.slug}>
                      <Link
                        href={`/portal/code/article/${a.slug}${pinQs}`}
                        className="portal-code-chapter-nav__article block rounded py-1 pr-1 text-[10px] text-[var(--scorp-muted)] hover:text-[var(--scorp-text)]"
                      >
                        {a.reference.replace(/^Article\s+/i, "Art. ")}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <>
      <button
        type="button"
        className="portal-code-chapter-toggle scorp-btn-ghost mb-3 w-full px-3 py-2 text-xs min-[1440px]:hidden"
        onClick={() => setMobileOpen((v) => !v)}
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? "Masquer les chapitres" : "Chapitres"}
      </button>
      <div
        className={`portal-code-chapter-nav portal-code-chapter-nav--collapsible portal-code-chapter-nav--desktop ${
          mobileOpen ? "block" : "hidden"
        }`}
      >
        {list}
      </div>
    </>
  );
}