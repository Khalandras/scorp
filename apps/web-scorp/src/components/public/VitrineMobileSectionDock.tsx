"use client";

import { vitrineHomeSections } from "@/lib/vitrine-sections";

export function VitrineMobileSectionDock() {
  return (
    <nav
      className="scorp-mobile-section-dock xl:hidden"
      aria-label="Sections de la page d'accueil"
    >
      <ul className="flex items-center justify-between gap-1 font-mono text-[9px] uppercase tracking-wider text-[var(--scorp-muted)]">
        {vitrineHomeSections.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              className="scorp-focus-ring block rounded px-1.5 py-1 hover:text-[var(--scorp-gold)]"
            >
              {String(i + 1).padStart(2, "0")}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
