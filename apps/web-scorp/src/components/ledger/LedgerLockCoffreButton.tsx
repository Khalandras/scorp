"use client";

import { useFormStatus } from "react-dom";
import { lockLedgerGate } from "@/app/actions";
import { facadeLedgerGate } from "@/content/facade";

function LockSubmit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="text-sm text-[var(--ledger-muted)] hover:text-[var(--ledger-accent)]" disabled={pending}>
      {pending ? "…" : facadeLedgerGate.lockCoffre}
    </button>
  );
}

export function LedgerLockCoffreButton() {
  return (
    <form action={lockLedgerGate}>
      <LockSubmit />
    </form>
  );
}