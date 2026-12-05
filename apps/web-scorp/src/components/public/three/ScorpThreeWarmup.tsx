"use client";

import { useEffect } from "react";
import { preloadScorpThree } from "@/lib/scorp-three-preload";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";

/** Preload le chunk three après l’intro vitrine ou immédiatement si intro off. */
export function ScorpThreeWarmup() {
  const { phase } = useVitrineIntro();
  const reduce = useReducedMotion();
  const ready = !reduce && (phase === "online" || phase === "off");

  useEffect(() => {
    if (!ready) return;
    preloadScorpThree();
  }, [ready]);

  return null;
}