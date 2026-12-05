"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { HeroVisualFallback } from "@/components/public/three/HeroVisualFallback";
import { isScorpWebglFailed, markScorpWebglFailed } from "@/lib/scorp-webgl-state";
import { preloadScorpThree } from "@/lib/scorp-three-preload";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const HeroSealScene = dynamic(
  () => import("@/components/public/three/scorp-three-scenes").then((m) => m.HeroSealScene),
  { ssr: false, loading: () => null },
);

export function HeroSealLayer() {
  const reduce = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    if (reduce || isScorpWebglFailed()) return;
    preloadScorpThree();
  }, [reduce]);

  const useFallbackOnly = reduce || webglFailed || isScorpWebglFailed();
  const showSvg = useFallbackOnly || !sceneReady;

  return (
    <div className="absolute -right-2 top-4 h-52 w-52 opacity-[0.32]" aria-hidden>
      {showSvg ? <HeroVisualFallback className="h-full w-full" /> : null}
      {!useFallbackOnly ? (
        <div className="pointer-events-none absolute inset-0 h-full w-full">
          <HeroSealScene
            onGlError={() => {
              markScorpWebglFailed();
              setWebglFailed(true);
            }}
            onReady={() => setSceneReady(true)}
          />
        </div>
      ) : null}
    </div>
  );
}