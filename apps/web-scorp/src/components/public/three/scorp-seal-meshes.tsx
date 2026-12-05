"use client";

import { Edges } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import type { ScorpThreeColors } from "@/components/public/three/scorp-three-colors";

const SEAL_ROT_SPEED = 0.018;

type SealMeshesProps = {
  colors: ScorpThreeColors;
  animate?: boolean;
  scale?: number;
};

export function SealMeshes({ colors, animate = true, scale = 1 }: SealMeshesProps) {
  const groupRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!animate || !groupRef.current) return;
    groupRef.current.rotation.z += delta * SEAL_ROT_SPEED;
  });

  const material = useMemo(
    () => ({
      color: colors.gold,
      metalness: 0.28,
      roughness: 0.72,
    }),
    [colors.gold],
  );

  return (
    <group ref={groupRef} scale={scale}>
      <mesh>
        <torusGeometry args={[1.35, 0.018, 12, 96]} />
        <meshStandardMaterial {...material} transparent opacity={0.85} />
        <Edges color={colors.gold} threshold={12} />
      </mesh>

      <mesh rotation={[0, 0, Math.PI / 4]}>
        <octahedronGeometry args={[0.82, 0]} />
        <meshStandardMaterial {...material} wireframe transparent opacity={0.55} />
        <Edges color={colors.gold} />
      </mesh>

      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[0.02, 2.8, 0.02]} />
        <meshStandardMaterial color={colors.muted} metalness={0.1} roughness={0.9} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[2.8, 0.02, 0.02]} />
        <meshStandardMaterial color={colors.gold} metalness={0.25} roughness={0.75} transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

export function SealLighting({ colors }: { colors: ScorpThreeColors }) {
  return (
    <>
      <ambientLight intensity={0.35} color={colors.cold} />
      <directionalLight position={[2.5, 2, 3]} intensity={0.9} color={colors.gold} />
      <directionalLight position={[-2, -1, 1]} intensity={0.15} color={colors.cold} />
    </>
  );
}