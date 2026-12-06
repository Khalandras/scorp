"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLedgerTransitionOptional } from "@/components/ledger/LedgerTransitionContext";

export function LedgerUnlockGateGuard({
  gateOpen,
  children,
}: {
  gateOpen: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const transition = useLedgerTransitionOptional();
  const phase = transition?.phase ?? "idle";

  useEffect(() => {
    if (!gateOpen) return;
    if (phase !== "idle") return;
    router.replace("/ledger");
  }, [gateOpen, phase, router]);

  return children;
}