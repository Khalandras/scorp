"use client";

import { useEffect, useMemo } from "react";
import { ScorpThreeCanvas } from "@/components/public/three/ScorpThreeCanvas";
import { readScorpThreeColors } from "@/components/public/three/scorp-three-colors";
import { SealLighting } from "@/components/public/three/scorp-seal-meshes";
import { SealMeshContent } from "@/components/public/three/SealMeshContent";

type HeroSealSceneProps = {
  onGlError?: () => void;
  onReady?: () => void;
};

function SceneReady({ onReady }: { onReady?: () => void }) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return null;
}

export function HeroSealScene({ onGlError, onReady }: HeroSealSceneProps) {
  const colors = useMemo(() => readScorpThreeColors(), []);

  return (
    <ScorpThreeCanvas
      className="h-full w-full"
      onGlError={onGlError}
      style={{ background: "transparent" }}
      camera={{ position: [0, 0, 4.2], fov: 42, near: 0.1, far: 20 }}
    >
      <SceneReady onReady={onReady} />
      <SealLighting colors={colors} />
      <SealMeshContent colors={colors} animate />
    </ScorpThreeCanvas>
  );
}