"use client";

import { usePathname } from "next/navigation";
import { LedgerConstellationHost } from "@/components/ledger/LedgerConstellationHost";
import { LedgerGateEffectsProvider } from "@/components/ledger/LedgerGateEffectsContext";
import {
  LedgerTransitionProvider,
  useLedgerTransitionOptional,
} from "@/components/ledger/LedgerTransitionContext";
import { LedgerUnsealOverlay } from "@/components/ledger/LedgerUnsealOverlay";
import { OrderShell } from "@/components/ledger/OrderShell";

function LedgerLayoutInner({
  children,
  canWrite,
}: {
  children: React.ReactNode;
  canWrite: boolean;
}) {
  const pathname = usePathname() ?? "";
  const transition = useLedgerTransitionOptional();
  const phase = transition?.phase ?? "idle";
  const onUnlock = pathname.startsWith("/ledger/unlock");
  const transitionActive = phase !== "idle";
  const showGateShell = onUnlock || phase === "unsealing";
  const viewportLock = pathname === "/ledger" && !transitionActive;
  const mapChrome = pathname === "/ledger" && !transitionActive;

  return (
    <LedgerGateEffectsProvider>
      <LedgerUnsealOverlay />
      <OrderShell
        viewportLock={viewportLock}
        mapChrome={mapChrome}
        gateMode={showGateShell}
        meltShell={phase !== "idle"}
        transitionActive={transitionActive}
      >
        <div className="relative flex min-h-0 flex-1 flex-col">
          <LedgerConstellationHost canWrite={canWrite} />
          <div
            className={[
              "relative z-[2] flex min-h-0 flex-1 flex-col",
              pathname === "/ledger" ? "pointer-events-none" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {children}
          </div>
        </div>
      </OrderShell>
    </LedgerGateEffectsProvider>
  );
}

export function LedgerLayoutClient({
  children,
  canWrite,
}: {
  children: React.ReactNode;
  canWrite: boolean;
}) {
  return (
    <LedgerTransitionProvider>
      <LedgerLayoutInner canWrite={canWrite}>{children}</LedgerLayoutInner>
    </LedgerTransitionProvider>
  );
}