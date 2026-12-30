"use client";

import Link from "next/link";
import { useState } from "react";
import { facadeCode } from "@/content/facade";
import type { ChapterTreeNode } from "@/lib/legal/legal-chapter-tree";

export function CodeChapterSidebar({
  chapters,
  activeChapter,
  baseQs,
}: {
  chapters: ChapterTreeNode[];
  activeChapter?: string;
  baseQs: string;
}) {
  const [open, setOpen] = useState(false);

  const list = (
    <ul className="space-y-1 text-xs">
      <li>
        <Link
          href={`/portal/code?${baseQs}`}
          className={`block rounded px-2 py-1.5 ${!activeChapter ? "bg-white/10 text-white" : "text-[var(--scorp-muted)] hover:text-white"}`}
        >
          {facadeCode.chapterAll}
        </Link>
      </li>
      {chapters.map((ch) => {
        const p = new URLSearchParams(baseQs);
        p.set("chapter", ch.chapterPath);
        const href = `/portal/code?${p.toString()}`;
        const active = activeChapter === ch.chapterPath;
        return (
          <li key={ch.chapterPath}>
            <Link
              href={href}
              className={`block rounded px-2 py-1.5 ${active ? "bg-white/10 text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)] hover:text-white"}`}
            >
              {ch.chapterPath}
              <span className="ml-1 text-[10px] opacity-70">({ch.count})</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <div className="hidden lg:block">
        <nav
          className="portal-card portal-doc-preview-sticky-nav p-3"
          aria-label={facadeCode.chapterNavLabel}
        >
          <p className="mb-2 text-xs font-medium text-white">{facadeCode.chapterNavTitle}</p>
          {list}
        </nav>
      </div>
      <div className="lg:hidden">
        <button type="button" className="scorp-btn-secondary mt-4 w-full text-sm" onClick={() => setOpen(true)}>
          {facadeCode.chapterNavOpen}
        </button>
        {open ? (
          <div className="fixed inset-0 z-40 flex">
            <button type="button" className="flex-1 bg-black/50" aria-label={facadeCode.dialogClose} onClick={() => setOpen(false)} />
            <div className="portal-card h-full w-[min(100%,20rem)] overflow-y-auto p-4">
              <p className="text-sm font-medium text-white">{facadeCode.chapterNavTitle}</p>
              <div className="mt-3">{list}</div>
              <button type="button" className="scorp-btn-secondary mt-4 w-full text-sm" onClick={() => setOpen(false)}>
                {facadeCode.dialogClose}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}