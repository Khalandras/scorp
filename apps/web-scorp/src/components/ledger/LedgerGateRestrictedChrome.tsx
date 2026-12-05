"use client";

import { facadeLedgerGate } from "@/content/facade";

export function LedgerGateRestrictedChrome() {
  return (
    <>
      <header className="ledger-gate-restricted-band">
        <p className="ledger-gate-restricted-band__title">{facadeLedgerGate.restrictedBanner}</p>
        <p className="ledger-gate-restricted-band__sub">{facadeLedgerGate.surveillanceLine}</p>
      </header>
      <div className="ledger-gate-watermark" aria-hidden>
        {facadeLedgerGate.watermark}
      </div>
    </>
  );
}