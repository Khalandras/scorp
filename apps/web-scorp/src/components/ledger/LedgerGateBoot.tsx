"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function LedgerGateBoot() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(!reduce);

  useEffect(() => {
    if (reduce) return;
    const t = window.setTimeout(() => setActive(false), 900);
    return () => window.clearTimeout(t);
  }, [reduce]);

  if (!active) return null;

  return (
    <div className="ledger-gate-boot" aria-hidden>
      <div className="scorp-boot-glitch-noise ledger-gate-boot__noise" />
      <div className="scorp-boot-glitch-chroma scorp-boot-glitch-chroma--r ledger-gate-boot__chroma" />
      <div className="scorp-boot-glitch-chroma scorp-boot-glitch-chroma--b ledger-gate-boot__chroma" />
      <div className="scorp-boot-glitch-overlay ledger-gate-boot__overlay" />
    </div>
  );
}