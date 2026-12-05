"use client";

import { useMemo } from "react";
import { ScorpThreeCanvas } from "@/components/public/three/ScorpThreeCanvas";
import { readScorpThreeColors } from "@/components/public/three/scorp-three-colors";
import { SealLighting } from "@/components/public/three/scorp-seal-meshes";
import { SealMeshContent } from "@/components/public/three/SealMeshContent";

type LoginSealSceneProps = {
  onGlError?: () => void;
};

export function LoginSealScene({ onGlError }: LoginSealSceneProps) {
  const colors = useMemo(() => readScorpThreeColors(), []);

  return (
    <ScorpThreeCanvas
      className="h-full w-full"
      onGlError={onGlError}
      style={{ background: "transparent" }}
      camera={{ position: [0, 0, 3.4], fov: 40, near: 0.1, far: 12 }}
    >
      <SealLighting colors={colors} />
      <SealMeshContent colors={colors} animate={false} scale={0.28} />
    </ScorpThreeCanvas>
  );
}