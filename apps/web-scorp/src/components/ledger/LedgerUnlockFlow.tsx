"use client";

import { LedgerUnlockGateForm } from "@/components/ledger/LedgerUnlockGateForm";
import { LedgerUnlockPanel } from "@/components/ledger/LedgerUnlockPanel";

export function LedgerUnlockFlow({
  gateConfigured,
  errMessage,
}: {
  gateConfigured: boolean;
  errMessage: string | null;
}) {
  return (
    <LedgerUnlockPanel>
      <LedgerUnlockGateForm gateConfigured={gateConfigured} errMessage={errMessage} />
    </LedgerUnlockPanel>
  );
}