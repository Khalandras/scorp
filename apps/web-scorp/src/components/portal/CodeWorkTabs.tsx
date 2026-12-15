"use client";

import Link from "next/link";
import { LEGAL_WORKS, WORK_ALL } from "@/lib/legal/works";

export function CodeWorkTabs({
  work,
  q,
  corpusKey,
}: {
  work: string;
  q?: string;
  corpusKey: string;
}) {
  const qs = (w: string) => {
    const p = new URLSearchParams();
    p.set("corpus", corpusKey);
    p.set("work", w);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `?${s}` : "";
  };

  const allActive = work === WORK_ALL;

  return (
    <div
      className="mt-6 flex flex-nowrap gap-2 overflow-x-auto snap-x snap-mandatory no-scrollbar"
      role="tablist"
      aria-label="Ouvrages"
    >
      <Link
        href={`/portal/code${qs(WORK_ALL)}`}
        role="tab"
        aria-selected={allActive}
        className={`scorp-focus-ring shrink-0 snap-start min-h-[38px] rounded border px-3 py-1.5 text-xs uppercase tracking-wider transition-colors ${
          allActive
            ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
            : "border-[var(--portal-border)] text-[var(--scorp-muted)] hover:text-[var(--scorp-text)]"
        }`}
      >
        Collection
      </Link>
      {LEGAL_WORKS.map((w) => {
        const active = !allActive && work === w.key;
        return (
          <Link
            key={w.key}
            href={`/portal/code${qs(w.key)}`}
            role="tab"
            aria-selected={active}
            className={`scorp-focus-ring shrink-0 snap-start min-h-[38px] rounded border px-3 py-1.5 text-xs uppercase tracking-wider transition-colors ${
              active
                ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
                : "border-[var(--portal-border)] text-[var(--scorp-muted)] hover:text-[var(--scorp-text)]"
            }`}
          >
            {w.short}
          </Link>
        );
      })}
    </div>
  );
}
