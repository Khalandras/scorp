"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { isScorpWebglFailed, markScorpWebglFailed } from "@/lib/scorp-webgl-state";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const LoginSealScene = dynamic(
  () => import("@/components/public/three/scorp-three-scenes").then((m) => m.LoginSealScene),
  { ssr: false, loading: () => null },
);

export function LoginSealBackdrop() {
  const reduce = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);

  if (reduce || webglFailed || isScorpWebglFailed()) {
    return null;
  }

  return (
    <div
      className="pointer-events-none absolute left-1/2 top-[88px] z-0 h-36 w-36 -translate-x-1/2 opacity-[0.12] md:top-[96px]"
      aria-hidden
    >
      <LoginSealScene
        onGlError={() => {
          markScorpWebglFailed();
          setWebglFailed(true);
        }}
      />
    </div>
  );
}