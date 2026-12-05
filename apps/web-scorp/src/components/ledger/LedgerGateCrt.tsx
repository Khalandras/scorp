"use client";

import { useReducedMotion } from "@/lib/use-reduced-motion";

export function LedgerGateCrt() {
  const reduce = useReducedMotion();
  return (
    <div
      className={`scorp-crt-layer ledger-gate-crt pointer-events-none fixed inset-0 z-[3] ${reduce ? "scorp-crt-layer--static" : ""}`}
      aria-hidden
    />
  );
}