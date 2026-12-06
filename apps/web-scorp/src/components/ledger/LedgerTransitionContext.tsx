"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  LEDGER_INLINE_UNSEAL_KEY,
  LEDGER_UNSEAL_HANDOFF_MS,
  markLedgerUnsealed,
} from "@/lib/ledger-seal-manifest";

export type LedgerTransitionPhase = "idle" | "unsealing" | "revealing";

type LedgerTransitionValue = {
  phase: LedgerTransitionPhase;
  unsealStartedAt: number | null;
  constellationEnabled: boolean;
  dissolving: boolean;
  startUnseal: () => void;
  onAuthSuccess: () => void;
  abortUnseal: () => void;
};

const LedgerTransitionContext = createContext<LedgerTransitionValue | null>(null);

export function useLedgerTransition(): LedgerTransitionValue {
  const ctx = useContext(LedgerTransitionContext);
  if (!ctx) {
    throw new Error("useLedgerTransition doit être utilisé sous LedgerTransitionProvider");
  }
  return ctx;
}

export function useLedgerTransitionOptional(): LedgerTransitionValue | null {
  return useContext(LedgerTransitionContext);
}

export function LedgerTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [phase, setPhase] = useState<LedgerTransitionPhase>("idle");
  const [unsealStartedAt, setUnsealStartedAt] = useState<number | null>(null);
  const [constellationEnabled, setConstellationEnabled] = useState(false);
  const [dissolving, setDissolving] = useState(false);
  const completeTimer = useRef<number | null>(null);
  const revealTimer = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (completeTimer.current !== null) {
      window.clearTimeout(completeTimer.current);
      completeTimer.current = null;
    }
    if (revealTimer.current !== null) {
      window.clearTimeout(revealTimer.current);
      revealTimer.current = null;
    }
  }, []);

  const completeUnseal = useCallback(() => {
    clearTimers();
    try {
      sessionStorage.setItem(LEDGER_INLINE_UNSEAL_KEY, "1");
    } catch {
      /* ignore */
    }
    markLedgerUnsealed();
    setPhase("idle");
    setDissolving(false);
    setUnsealStartedAt(null);
  }, [clearTimers]);

  const startUnseal = useCallback(() => {
    clearTimers();
    const started = performance.now();
    setUnsealStartedAt(started);
    setPhase("unsealing");
    setDissolving(true);
    revealTimer.current = window.setTimeout(() => setPhase("revealing"), 1400);
    completeTimer.current = window.setTimeout(
      () => completeUnseal(),
      LEDGER_UNSEAL_HANDOFF_MS.overlayFadeMs,
    );
  }, [clearTimers, completeUnseal]);

  const onAuthSuccess = useCallback(() => {
    setConstellationEnabled(true);
    router.replace("/ledger");
  }, [router]);

  const abortUnseal = useCallback(() => {
    clearTimers();
    setPhase("idle");
    setUnsealStartedAt(null);
    setDissolving(false);
    setConstellationEnabled(false);
  }, [clearTimers]);

  const value = useMemo(
    () => ({
      phase,
      unsealStartedAt,
      constellationEnabled,
      dissolving,
      startUnseal,
      onAuthSuccess,
      abortUnseal,
    }),
    [
      phase,
      unsealStartedAt,
      constellationEnabled,
      dissolving,
      startUnseal,
      onAuthSuccess,
      abortUnseal,
    ],
  );

  return <LedgerTransitionContext.Provider value={value}>{children}</LedgerTransitionContext.Provider>;
}