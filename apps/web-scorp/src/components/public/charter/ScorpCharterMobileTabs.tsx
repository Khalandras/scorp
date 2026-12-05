"use client";

import type { CharterPillar } from "@/lib/charter-constellation";

type ScorpCharterMobileTabsProps = {
  pillars: CharterPillar[];
  activeIndex: number;
  onSelect: (index: number) => void;
};

export function ScorpCharterMobileTabs({ pillars, activeIndex, onSelect }: ScorpCharterMobileTabsProps) {
  return (
    <div className="scorp-charter-tabs" role="tablist" aria-label="Charte du cabinet">
      {pillars.map((pillar, index) => {
        const selected = index === activeIndex;
        return (
          <button
            key={pillar.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={`scorp-charter-tab scorp-focus-ring${selected ? " scorp-charter-tab--active" : ""}`}
            onClick={() => onSelect(index)}
          >
            <span className="font-display text-lg">{pillar.n}</span>
            <span className="mt-1 block text-[10px] uppercase tracking-wider">{pillar.title}</span>
          </button>
        );
      })}
    </div>
  );
}
