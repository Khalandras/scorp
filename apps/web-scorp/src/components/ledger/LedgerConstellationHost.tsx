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
        "ledger-constellation-host absolute inset-0 flex min-h-0 flex-col",
        phase === "revealing" ? "z-[3]" : "z-[1]",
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