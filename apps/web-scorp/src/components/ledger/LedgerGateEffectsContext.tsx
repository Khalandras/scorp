"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export const LEDGER_GATE_ATTEMPTS_KEY = "ledger_gate_attempts";

type LedgerGateEffectsValue = {
  breachLevel: number;
  breachActive: boolean;
  triggerBreach: (level: number) => void;
};

const LedgerGateEffectsContext = createContext<LedgerGateEffectsValue | null>(null);

export function LedgerGateEffectsProvider({ children }: { children: ReactNode }) {
  const [breachLevel, setBreachLevel] = useState(0);
  const [breachActive, setBreachActive] = useState(false);

  const triggerBreach = useCallback((level: number) => {
    const clamped = Math.max(1, Math.min(level, 9));
    setBreachLevel(clamped);
    setBreachActive(true);
    const duration = clamped >= 3 ? 1180 : clamped === 2 ? 980 : 820;
    window.setTimeout(() => setBreachActive(false), duration);
  }, []);

  const value = useMemo(
    () => ({ breachLevel, breachActive, triggerBreach }),
    [breachLevel, breachActive, triggerBreach],
  );

  return (
    <LedgerGateEffectsContext.Provider value={value}>{children}</LedgerGateEffectsContext.Provider>
  );
}

export function useLedgerGateEffects(): LedgerGateEffectsValue {
  const ctx = useContext(LedgerGateEffectsContext);
  if (!ctx) {
    throw new Error("useLedgerGateEffects requires LedgerGateEffectsProvider");
  }
  return ctx;
}

export function useLedgerGateEffectsOptional(): LedgerGateEffectsValue | null {
  return useContext(LedgerGateEffectsContext);
}