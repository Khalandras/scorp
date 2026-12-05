"use client";

import type { ReactNode } from "react";
import { LedgerReveal } from "@/components/ledger/LedgerReveal";

export function LedgerUnlockPanel({ children }: { children: ReactNode }) {
  return (
    <LedgerReveal>
      <div className="ledger-order-panel ledger-unlock-tilt p-8">{children}</div>
    </LedgerReveal>
  );
}
