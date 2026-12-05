"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isLedgerSealTransitionActive } from "@/lib/ledger-seal-manifest";

export function LedgerUnlockGateGuard({
  gateOpen,
  children,
}: {
  gateOpen: boolean;
  children: ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!gateOpen) return;
    if (isLedgerSealTransitionActive()) return;
    router.replace("/ledger");
  }, [gateOpen, router]);

  return children;
}