"use client";

import type { RefObject } from "react";
import { ScorpCharterHub } from "./ScorpCharterHub";
import { ScorpCharterLinks } from "./ScorpCharterLinks";
import { ScorpCharterNodes } from "./ScorpCharterNodes";
import { CharterHubBackdrop } from "@/components/public/three/CharterHubBackdrop";
import {
  SCORP_CHARTER_DEFAULT_HUB,
  SCORP_CHARTER_SKY_LAYOUT,
  type CharterPillar,
  type LinkGeometry,
} from "@/lib/charter-constellation";

type ScorpCharterSkyProps = {
  variant?: "home" | "cabinet";
  enable3dHub?: boolean;
  skyRef: RefObject<HTMLDivElement | null>;
  hubRef: RefObject<HTMLButtonElement | null>;
  tokenRefs: RefObject<(HTMLSpanElement | null)[]>;
  pillars: CharterPillar[];
  activeIndex: number;
  linkAnimKey: number;
  geometry: LinkGeometry | null;
  animateLinks: boolean;
  showHint: boolean;
  onHubClick: () => void;
  onSelect: (index: number) => void;
  onPillarHover?: (index: number | null) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
};

export function ScorpCharterSky({
  variant = "home",
  enable3dHub = true,
  skyRef,
  hubRef,
  tokenRefs,
  pillars,
  activeIndex,
  linkAnimKey,
  geometry,
  animateLinks,
  showHint,
  onHubClick,
  onSelect,
  onPillarHover,
  onKeyDown,
}: ScorpCharterSkyProps) {
  const hub = geometry?.hub ?? SCORP_CHARTER_DEFAULT_HUB;
  const { cx, cy, rx, ry } = SCORP_CHARTER_SKY_LAYOUT;

  return (
    <div ref={skyRef} className="scorp-charter-sky">
      <CharterHubBackdrop variant={variant} enabled={enable3dHub} />
      <svg className="scorp-charter-orbit-svg relative z-[1]" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <g className="scorp-charter-orbit-spin">
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            className="scorp-charter-orbit"
            vectorEffect="non-scaling-stroke"
          />
        </g>
        <ScorpCharterLinks
          pillars={pillars}
          geometry={geometry}
          hub={hub}
          activeIndex={activeIndex}
          linkAnimKey={linkAnimKey}
          animateLinks={animateLinks}
        />
      </svg>

      <ScorpCharterHub hubRef={hubRef} onHubClick={onHubClick} />

      <ScorpCharterNodes
        pillars={pillars}
        activeIndex={activeIndex}
        tokenRefs={tokenRefs}
        onSelect={onSelect}
        onPillarHover={onPillarHover}
        onKeyDown={onKeyDown}
      />

      {showHint ? (
        <p className="scorp-charter-hint" aria-live="polite">
          Cliquez un pilier ou le hub pour explorer la charte.
        </p>
      ) : null}
    </div>
  );
}
