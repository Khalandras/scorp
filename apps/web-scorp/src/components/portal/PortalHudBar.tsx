"use client";

import { useCallback, useEffect, useState } from "react";
import { SignalCenterDrawer } from "@/components/portal/SignalCenterDrawer";
import { LedgerPortalHudGate } from "@/components/portal/LedgerPortalHudGate";
import { PortalChronoHeader } from "@/components/portal/PortalChronoHeader";
import { PortalFieldModeToggle } from "@/components/portal/PortalFieldModeToggle";
import { PortalRecentsBar } from "@/components/portal/PortalRecentsBar";
import { facadePortal, facadePortalNav } from "@/content/facade";

function formatClock(d: Date): string {
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function PortalHudBar({
  ledgerHudGateEnabled = false,
  clientFacingHud = false,
  onOpenCommandPalette,
}: {
  ledgerHudGateEnabled?: boolean;
  clientFacingHud?: boolean;
  onOpenCommandPalette?: () => void;
}) {
  const [clock, setClock] = useState<string | null>(null);
  const [signalsOpen, setSignalsOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(async () => {
    const res = await fetch("/api/portal/notifications");
    if (!res.ok) return;
    const data = (await res.json()) as { unreadCount?: number };
    setUnread(data.unreadCount ?? 0);
  }, []);

  useEffect(() => {
    void refreshUnread();
    const id = window.setInterval(() => void refreshUnread(), 60_000);
    return () => window.clearInterval(id);
  }, [refreshUnread]);

  useEffect(() => {
    const tick = () => setClock(formatClock(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="portal-hud-bar hidden border-t border-[var(--portal-border)] py-1.5 sm:block">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-4 px-4">
        <LedgerPortalHudGate enabled={ledgerHudGateEnabled} className="shrink-0">
          {clientFacingHud ? facadePortalNav.hudChannelClient : facadePortal.hudChannelLabel}
        </LedgerPortalHudGate>
        <span className="hidden shrink-0 text-[color-mix(in_srgb,var(--scorp-muted)_90%,transparent)] lg:inline">
          SECTEUR · OUTILS
        </span>
        {onOpenCommandPalette ? (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="shrink-0 font-portal-mono min-h-[34px] rounded px-2.5 text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
          >
            Recherche · Ctrl+K
          </button>
        ) : null}
        <PortalFieldModeToggle />
        <div className="max-w-[40%] min-w-0 flex-1">
          <PortalRecentsBar />
        </div>
        <PortalChronoHeader />
        <button
          type="button"
          onClick={() => setSignalsOpen(true)}
          className="relative shrink-0 font-portal-mono min-h-[34px] rounded px-2.5 text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
          aria-label="Signaux"
        >
          Signal
          {unread > 0 ? (
            <span className="absolute -right-2 -top-1 min-w-[14px] rounded-full bg-[var(--scorp-gold)] px-1 text-[9px] text-black">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </button>
        {clock ? (
          <span className="ml-auto hidden shrink-0 tabular-nums text-[var(--portal-cyber-accent-dim)] lg:inline">
            {clock}
          </span>
        ) : null}
        <SignalCenterDrawer
          open={signalsOpen}
          onClose={() => {
            setSignalsOpen(false);
            void refreshUnread();
          }}
        />
      </div>
    </div>
  );
}