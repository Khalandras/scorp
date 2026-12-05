"use client";

import { useEffect, useRef, useState } from "react";
import { LedgerSealTransition } from "@/components/ledger/LedgerSealTransition";
import { LedgerUnlockGateForm } from "@/components/ledger/LedgerUnlockGateForm";
import { LedgerUnlockPanel } from "@/components/ledger/LedgerUnlockPanel";
import { facadeLedgerGate } from "@/content/facade";
import { isLedgerSealTransitionActive, markLedgerSealTransition } from "@/lib/ledger-seal-manifest";

export function LedgerUnlockFlow({
  gateConfigured,
  errMessage,
}: {
  gateConfigured: boolean;
  errMessage: string | null;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    if (isLedgerSealTransitionActive()) {
      setUnlocking(true);
    }
  }, []);

  const beginTransition = () => {
    markLedgerSealTransition();
    setUnlocking(true);
  };

  return (
    <>
      <LedgerUnlockPanel>
        <div ref={panelRef} className={unlocking ? "ledger-unlock-panel--sealing" : undefined}>
          {unlocking ? (
            <div className="ledger-gate-incident min-h-[280px] p-6 opacity-0" aria-hidden />
          ) : (
            <LedgerUnlockGateForm
              gateConfigured={gateConfigured}
              errMessage={errMessage}
              onUnlockSuccess={beginTransition}
            />
          )}
        </div>
      </LedgerUnlockPanel>
      {unlocking ? (
        <LedgerSealTransition panelAnchorRef={panelRef} />
      ) : null}
      {unlocking ? (
        <p className="sr-only" role="status">
          {facadeLedgerGate.sealBridgeLine}
        </p>
      ) : null}
    </>
  );
}