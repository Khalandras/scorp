"use client";

import { useReducedMotion } from "@/lib/use-reduced-motion";

export function VitrineCrtLayer() {
  const reduce = useReducedMotion();
  return (
    <div
      className={`scorp-crt-layer pointer-events-none fixed inset-0 z-[2] ${reduce ? "scorp-crt-layer--static" : ""}`}
      aria-hidden
    />
  );
}
