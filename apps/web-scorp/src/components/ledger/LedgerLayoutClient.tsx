"use client";

import { usePathname } from "next/navigation";
import { LedgerGateEffectsProvider } from "@/components/ledger/LedgerGateEffectsContext";
import { LedgerUnsealOverlay } from "@/components/ledger/LedgerUnsealOverlay";
import { OrderShell } from "@/components/ledger/OrderShell";

export function LedgerLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const gateMode = pathname.startsWith("/ledger/unlock");
  const viewportLock = !gateMode;

  return (
    <LedgerGateEffectsProvider>
      <LedgerUnsealOverlay enabled={!gateMode} />
      <OrderShell viewportLock={viewportLock} gateMode={gateMode}>
        {children}
      </OrderShell>
    </LedgerGateEffectsProvider>
  );
}