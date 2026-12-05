"use client";

import { getScorp3dSealMode, SCORP_3D_SEAL_URL } from "@/lib/scorp-3d-config";

let preloaded = false;

/** Un seul chunk `scorp-three-scenes` pour hero, charte et login. */
export function preloadScorpThree(): void {
  if (preloaded || typeof window === "undefined") return;
  preloaded = true;
  void import("@/components/public/three/scorp-three-scenes");
  if (getScorp3dSealMode() === "gltf") {
    void import("@react-three/drei").then(({ useGLTF }) => {
      useGLTF.preload(SCORP_3D_SEAL_URL);
    });
  }
}