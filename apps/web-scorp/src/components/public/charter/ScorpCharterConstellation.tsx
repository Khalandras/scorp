"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CharterList } from "@/components/public/CharterList";
import { charterPillars } from "@/lib/charter-constellation";
import { useCharterGeometry } from "@/lib/use-charter-geometry";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { CharterHubActiveContext } from "@/components/public/three/charter-hub-active";
import { ScorpCharterMobileTabs } from "./ScorpCharterMobileTabs";
import { ScorpCharterSky } from "./ScorpCharterSky";
import { ScorpCharterStage } from "./ScorpCharterStage";

type ScorpCharterConstellationProps = {
  variant: "home" | "cabinet";
};

export function ScorpCharterConstellation({ variant }: ScorpCharterConstellationProps) {
  const reduce = useReducedMotion();
  const skyRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLButtonElement>(null);
  const tokenRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hasOpened, setHasOpened] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [linkAnimKey, setLinkAnimKey] = useState(0);
  const [hubPillarIndex, setHubPillarIndex] = useState<number | null>(null);

  const { geometry, measure } = useCharterGeometry(skyRef, hubRef, tokenRefs, activeIndex);

  useEffect(() => {
    if (reduce) return;
    setHasOpened(true);
  }, [reduce]);

  const selectIndex = useCallback(
    (index: number) => {
      const next = Math.max(0, Math.min(charterPillars.length - 1, index));
      if (next !== activeIndex) setHasInteracted(true);
      if (next === activeIndex && hasOpened) return;
      setActiveIndex(next);
      setHasOpened(true);
      setLinkAnimKey((k) => k + 1);
      requestAnimationFrame(() => measure());
    },
    [activeIndex, hasOpened, measure],
  );

  const onHubClick = useCallback(() => {
    if (!hasInteracted) setHasInteracted(true);
    selectIndex(hasOpened ? activeIndex : 0);
  }, [activeIndex, hasInteracted, hasOpened, selectIndex]);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        selectIndex(activeIndex - 1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        selectIndex(activeIndex + 1);
      }
    },
    [activeIndex, selectIndex],
  );

  if (reduce) {
    return (
      <div className="scorp-charter-fallback">
        <p className="font-display text-xl text-white">Charte</p>
        <div className="mt-6">
          <CharterList />
        </div>
      </div>
    );
  }

  const activePillar = charterPillars[activeIndex]!;
  const stageVisible = hasOpened;

  return (
    <CharterHubActiveContext.Provider value={hubPillarIndex}>
      <div className="scorp-charter-constellation" role="region" aria-label="Charte du cabinet">
        <div className="hidden md:block">
          <ScorpCharterSky
            variant={variant}
            enable3dHub
            skyRef={skyRef}
            hubRef={hubRef}
            tokenRefs={tokenRefs}
            pillars={charterPillars}
            activeIndex={activeIndex}
            linkAnimKey={linkAnimKey}
            geometry={geometry}
            animateLinks
            showHint={!hasInteracted}
            onHubClick={onHubClick}
            onSelect={selectIndex}
            onPillarHover={setHubPillarIndex}
            onKeyDown={onKeyDown}
          />
        </div>

        <div className="md:hidden">
          <ScorpCharterMobileTabs
            pillars={charterPillars}
            activeIndex={activeIndex}
            onSelect={(i) => selectIndex(i)}
          />
        </div>

        {stageVisible ? (
          <ScorpCharterStage pillar={activePillar} variant={variant} visible />
        ) : null}
      </div>
    </CharterHubActiveContext.Provider>
  );
}
