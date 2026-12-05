"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { isScorpWebglFailed, markScorpWebglFailed } from "@/lib/scorp-webgl-state";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const CharterHubScene = dynamic(
  () => import("@/components/public/three/scorp-three-scenes").then((m) => m.CharterHubScene),
  { ssr: false, loading: () => null },
);

type CharterHubBackdropProps = {
  variant: "home" | "cabinet";
  enabled?: boolean;
};

export function CharterHubBackdrop({ variant, enabled = true }: CharterHubBackdropProps) {
  const reduce = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);

  if (!enabled || reduce || webglFailed || isScorpWebglFailed()) {
    return null;
  }

  return (
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-28 w-28 -translate-x-1/2 -translate-y-1/2 opacity-[0.22] md:h-32 md:w-32"
      aria-hidden
    >
      <CharterHubScene
        variant={variant}
        onGlError={() => {
          markScorpWebglFailed();
          setWebglFailed(true);
        }}
      />
    </div>
  );
}