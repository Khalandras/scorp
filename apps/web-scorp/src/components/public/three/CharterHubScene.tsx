"use client";

import { useMemo } from "react";
import { ScorpThreeCanvas } from "@/components/public/three/ScorpThreeCanvas";
import { readScorpThreeColors } from "@/components/public/three/scorp-three-colors";
import { SealLighting } from "@/components/public/three/scorp-seal-meshes";
import { SealMeshContent } from "@/components/public/three/SealMeshContent";

type CharterHubSceneProps = {
  variant: "home" | "cabinet";
  onGlError?: () => void;
};

export function CharterHubScene({ variant, onGlError }: CharterHubSceneProps) {
  const colors = useMemo(() => readScorpThreeColors(), []);
  const scale = variant === "cabinet" ? 0.42 : 0.36;

  return (
    <ScorpThreeCanvas
      className="h-full w-full"
      onGlError={onGlError}
      style={{ background: "transparent" }}
      camera={{ position: [0, 0, 3.6], fov: 38, near: 0.1, far: 12 }}
    >
      <SealLighting colors={colors} />
      <SealMeshContent colors={colors} animate={false} scale={scale} />
    </ScorpThreeCanvas>
  );
}