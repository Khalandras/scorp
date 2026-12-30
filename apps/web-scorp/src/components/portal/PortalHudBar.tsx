"use client";

import { Suspense } from "react";
import { LedgerPortalHudGate } from "@/components/portal/LedgerPortalHudGate";
import { PortalNavToggleButton } from "@/components/portal/PortalNavToggleButton";
import { PortalQuickSearch } from "@/components/portal/PortalQuickSearch";
import { PortalRecentsBar } from "@/components/portal/PortalRecentsBar";
import { PortalContextStrip } from "@/components/portal/shell/PortalContextStrip";
import { PortalHudClock } from "@/components/portal/shell/PortalHudClock";
import { PortalMotionToggle } from "@/components/portal/PortalMotionToggle";
import { facadePortal } from "@/content/facade";

export function PortalHudBar({ ledgerHudGateEnabled = false }: { ledgerHudGateEnabled?: boolean }) {
  return (
    <div className="portal-shell-container portal-hud-bar relative z-40 mx-auto hidden w-full min-w-0 max-w-[1800px] items-center gap-fib-2 border-t border-[var(--portal-border)] px-fib-3 py-fib-1 min-[768px]:flex">
      <PortalNavToggleButton />
      <LedgerPortalHudGate enabled={ledgerHudGateEnabled} className="shrink-0 text-[10px] uppercase tracking-widest">
        {facadePortal.hudChannelLabel}
      </LedgerPortalHudGate>
      <Suspense fallback={null}>
        <PortalContextStrip />
      </Suspense>
      <PortalQuickSearch />
      <PortalRecentsBar />
      <span className="ml-auto flex items-center gap-2">
        <PortalMotionToggle />
        <PortalHudClock />
      </span>
    </div>
  );
}