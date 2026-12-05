"use client";

import { useEffect, useState } from "react";
import { vitrineHomeSections } from "@/lib/vitrine-sections";

export function SectionIndexRail() {
  const [active, setActive] = useState<string>(vitrineHomeSections[0]!.id);

  useEffect(() => {
    const elements = vitrineHomeSections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const best = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (best?.target.id) setActive(best.target.id);
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: [0, 0.15, 0.4] },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <aside
      className="pointer-events-none fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 xl:block"
      aria-hidden
    >
      <ul className="space-y-3 text-right font-mono text-[10px] uppercase tracking-widest text-[var(--scorp-muted)]">
        {vitrineHomeSections.map((s, i) => {
          const isActive = active === s.id;
          return (
            <li key={s.id} className="flex items-center justify-end gap-2">
              {isActive ? (
                <span className="h-px w-4 shrink-0 bg-[var(--scorp-gold)]" aria-hidden />
              ) : null}
              <a
                href={`#${s.id}`}
                className={`pointer-events-auto scorp-focus-ring inline-block rounded px-1 transition-colors ${
                  isActive ? "text-[var(--scorp-gold)]" : "hover:text-[var(--scorp-gold)]"
                }`}
              >
                {String(i + 1).padStart(2, "0")} · {s.label}
              </a>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
