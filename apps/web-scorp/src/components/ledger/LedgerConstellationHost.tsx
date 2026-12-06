"use client";

import { usePathname } from "next/navigation";
import { LedgerConstellation } from "@/components/ledger/constellation/LedgerConstellation";
import { useLedgerTransitionOptional } from "@/components/ledger/LedgerTransitionContext";

export function LedgerConstellationHost({ canWrite }: { canWrite: boolean }) {
  const pathname = usePathname() ?? "";
  const transition = useLedgerTransitionOptional();

  if (pathname !== "/ledger") {
    return null;
  }

  const phase = transition?.phase ?? "idle";
  const interactive = phase === "idle" || phase === "revealing";

  return (
    <div
      className={[
        "ledger-constellation-host absolute inset-0 z-[1] flex min-h-0 flex-col",
        interactive ? "ledger-constellation-host--live" : "pointer-events-none",
        phase === "revealing" ? "ledger-constellation-host--revealed" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden={!interactive}
    >
      <LedgerConstellation canWrite={canWrite} />
    </div>
  );
}