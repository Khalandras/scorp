"use client";

import type { ReactNode } from "react";
import { LedgerReveal } from "@/components/ledger/LedgerReveal";

export function LedgerPageBody({ children }: { children: ReactNode }) {
  return (
    <LedgerReveal>
      <div className="h-full min-h-0 overflow-y-auto overscroll-contain">{children}</div>
    </LedgerReveal>
  );
}
