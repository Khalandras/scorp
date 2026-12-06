"use client";

import type { RefObject } from "react";
import {
  SCORP_CHARTER_ANGLES,
  charterNodePosition,
  type CharterPillar,
} from "@/lib/charter-constellation";

type ScorpCharterNodesProps = {
  pillars: CharterPillar[];
  activeIndex: number;
  tokenRefs: RefObject<(HTMLSpanElement | null)[]>;
  onSelect: (index: number) => void;
  onPillarHover?: (index: number | null) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
};

export function ScorpCharterNodes({
  pillars,
  activeIndex,
  tokenRefs,
  onSelect,
  onPillarHover,
  onKeyDown,
}: ScorpCharterNodesProps) {
  return (
    <div
      className="scorp-charter-nodes"
      role="radiogroup"
      aria-label="Piliers de la charte"
      onKeyDown={onKeyDown}
    >
      {pillars.map((pillar, index) => {
        const pos = charterNodePosition(SCORP_CHARTER_ANGLES[index]!);
        const isActive = index === activeIndex;

        return (
          <div key={pillar.id} className="scorp-charter-node-wrap" style={{ left: pos.left, top: pos.top }}>
            <button
              type="button"
              role="radio"
              aria-checked={isActive}
              aria-label={`${pillar.n} ${pillar.title}`}
              className={`scorp-charter-node scorp-focus-ring${isActive ? " scorp-charter-node--active" : ""}`}
              onClick={() => onSelect(index)}
              onMouseEnter={() => onPillarHover?.(index)}
              onMouseLeave={() => onPillarHover?.(null)}
              onFocus={() => onPillarHover?.(index)}
              onBlur={() => onPillarHover?.(null)}
            >
              <span className="scorp-charter-node__halo" aria-hidden />
              <span
                ref={(el) => {
                  tokenRefs.current[index] = el;
                }}
                className="scorp-charter-node__token font-display"
                aria-hidden
              >
                {pillar.n}
              </span>
              <span className="scorp-charter-node__label">{pillar.title}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
