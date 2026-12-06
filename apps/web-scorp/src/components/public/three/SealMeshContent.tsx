"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Component, type ReactNode, Suspense, useEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import { useCharterHubActiveIndex } from "@/components/public/three/charter-hub-active";
import { getScorp3dSealMode, SCORP_3D_SEAL_URL } from "@/lib/scorp-3d-config";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { SealMeshes } from "@/components/public/three/scorp-seal-meshes";
import type { ScorpThreeColors } from "@/components/public/three/scorp-three-colors";

type SealMeshContentProps = {
  colors: ScorpThreeColors;
  animate?: boolean;
  scale?: number;
};

const SEAL_ROT_SPEED = 0.018;

function SealGltfInner({ colors, animate, scale = 1 }: SealMeshContentProps) {
  const groupRef = useRef<Group>(null);
  const hubIndex = useCharterHubActiveIndex();
  const reduce = useReducedMotion();
  const { scene } = useGLTF(SCORP_3D_SEAL_URL);
  const clone = useMemo(() => scene.clone(true), [scene]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    if (!reduce && hubIndex !== null) {
      const target = hubIndex * (Math.PI / 3);
      group.rotation.z += (target - group.rotation.z) * 0.08;
      return;
    }
    if (animate && !reduce) {
      group.rotation.z += delta * SEAL_ROT_SPEED;
    }
  });

  useEffect(() => {
    clone.traverse((child) => {
      if ("material" in child && child.material && "color" in (child.material as object)) {
        const mat = child.material as { color?: { set?: (c: string) => void } };
        mat.color?.set?.(colors.gold);
      }
    });
  }, [clone, colors.gold]);

  return (
    <group ref={groupRef} scale={scale}>
      <primitive object={clone} />
    </group>
  );
}

class GltfSealErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

export function SealMeshContent(props: SealMeshContentProps) {
  if (getScorp3dSealMode() !== "gltf") {
    return <SealMeshes {...props} />;
  }

  const fallback = <SealMeshes {...props} />;

  return (
    <GltfSealErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <SealGltfInner {...props} />
      </Suspense>
    </GltfSealErrorBoundary>
  );
}

export type { ScorpThreeColors };