"use client";

import { useLedgerGateEffectsOptional } from "@/components/ledger/LedgerGateEffectsContext";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function LedgerGateBreachLayers() {
  const reduce = useReducedMotion();
  const fx = useLedgerGateEffectsOptional();
  if (reduce || !fx?.breachActive || fx.breachLevel < 3) return null;

  return (
    <div className="ledger-gate-breach-viewport" aria-hidden>
      <div className="scorp-nav-glitch-flash" />
      <div className="scorp-nav-glitch-chroma scorp-nav-glitch-chroma--r" />
      <div className="scorp-nav-glitch-chroma scorp-nav-glitch-chroma--b" />
      <div className="ledger-gate-breach-viewport__noise" />
    </div>
  );
}