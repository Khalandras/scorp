"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  honorairesSectionVisible,
  type HonorairesPageProfile,
  type HonorairesSectionId,
} from "@/lib/honoraires/honoraires-profile-filter";
import { vitrineHonorairesSections } from "@/lib/vitrine-honoraires-sections";

const SECTION_LETTER: Record<string, HonorairesSectionId> = {
  conseil: "A",
  particuliers: "B",
  entreprises: "C",
  judiciaire: "D",
  "mission-ponctuelle": "E",
  options: "F",
};

export function HonorairesSectionRail({ profile = "all" }: { profile?: HonorairesPageProfile }) {
  const sections = vitrineHonorairesSections.filter((s) => {
    const letter = SECTION_LETTER[s.id];
    return letter ? honorairesSectionVisible(letter, profile) : true;
  });
  const [active, setActive] = useState<string>(sections[0]?.id ?? "");

  useEffect(() => {
    const elements = sections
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
      { rootMargin: "-35% 0px -50% 0px", threshold: [0, 0.2, 0.5] },
    );
    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [sections]);

  return (
    <aside className="pointer-events-none fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 xl:block">
      <ul className="space-y-3 text-right font-mono text-[10px] uppercase tracking-widest text-[var(--scorp-muted)]">
        {sections.map((s, i) => {
          const isActive = active === s.id;
          return (
            <li key={s.id} className="relative flex items-center justify-end gap-2">
              {isActive ? (
                <motion.span
                  layoutId="honoraires-rail-active"
                  className="absolute right-0 h-px w-8 bg-[var(--scorp-gold)]"
                  aria-hidden
                />
              ) : null}
              <a
                href={`#${s.id}`}
                className={`pointer-events-auto scorp-focus-ring inline-block rounded px-1 ${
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