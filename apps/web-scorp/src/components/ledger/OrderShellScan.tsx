"use client";

import { useEffect, useState } from "react";
import { useLedgerGateEffectsOptional } from "@/components/ledger/LedgerGateEffectsContext";
import {
  LEDGER_UNSEALED_SESSION_KEY,
  LEDGER_UNSEAL_HANDOFF_MS,
} from "@/lib/ledger-seal-manifest";
import { CyberHudCursor } from "@/components/ui/CyberHudCursor";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function OrderShellScan({
  children,
  viewportLock = false,
  gateMode = false,
  meltShell = false,
  transitionActive = false,
}: {
  children: React.ReactNode;
  viewportLock?: boolean;
  gateMode?: boolean;
  meltShell?: boolean;
  transitionActive?: boolean;
}) {
  const reduce = useReducedMotion();
  const gateFx = useLedgerGateEffectsOptional();
  const [scanMode, setScanMode] = useState<"off" | "scan" | "unseal" | "gate-entry">("off");

  useEffect(() => {
    if (reduce) return;
    let unseal = false;
    try {
      unseal = sessionStorage.getItem(LEDGER_UNSEALED_SESSION_KEY) === "1";
      if (unseal) sessionStorage.removeItem(LEDGER_UNSEALED_SESSION_KEY);
    } catch {
      /* ignore */
    }

    if (unseal) {
      setScanMode("unseal");
      const t = window.setTimeout(() => setScanMode("off"), LEDGER_UNSEAL_HANDOFF_MS.shellUnsealMs);
      return () => window.clearTimeout(t);
    }

    if (gateMode) {
      setScanMode("gate-entry");
      const t = window.setTimeout(() => setScanMode("off"), 1300);
      return () => window.clearTimeout(t);
    }

    setScanMode("scan");
    const t = window.setTimeout(() => setScanMode("off"), 1300);
    return () => window.clearTimeout(t);
  }, [reduce, gateMode]);

  if (gateMode) {
    const breachLevel = !reduce && gateFx?.breachActive ? gateFx.breachLevel : 0;
    const shellClass = [
      "ledger-gate-shell",
      transitionActive ? "ledger-shell--unseal-active" : "",
      scanMode === "gate-entry" ? "ledger-gate-shell--entry-scan" : "",
      meltShell ? "ledger-gate-shell--melt" : "",
      breachLevel > 0
        ? `ledger-gate-shell--breach ledger-gate-shell--breach-${Math.min(breachLevel, 3)}`
        : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div
        className={`flex flex-col${viewportLock ? " h-dvh overflow-hidden" : " min-h-screen"} ${shellClass}`}
      >
        {!reduce ? <CyberHudCursor /> : null}
        {children}
      </div>
    );
  }

  const shellClass = [
    "ledger-shell",
    scanMode === "unseal" ? "ledger-shell--unseal" : "",
    scanMode === "scan" ? "ledger-shell--scan" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const showHudCursor = !reduce && scanMode === "unseal";

  return (
    <div
      className={`flex flex-col${viewportLock ? " h-dvh overflow-hidden" : " min-h-screen"} ${shellClass}`}
    >
      {showHudCursor ? <CyberHudCursor /> : null}
      {children}
    </div>
  );
}