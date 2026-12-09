"use client";

import { useEffect, useState } from "react";
import { LedgerPortalHudGate } from "@/components/portal/LedgerPortalHudGate";
import { PortalChronoHeader } from "@/components/portal/PortalChronoHeader";
import { PortalFieldModeToggle } from "@/components/portal/PortalFieldModeToggle";
import { PortalRecentsBar } from "@/components/portal/PortalRecentsBar";
import { facadePortal } from "@/content/facade";

function formatClock(d: Date): string {
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function PortalHudBar({
  ledgerHudGateEnabled = false,
  onOpenCommandPalette,
}: {
  ledgerHudGateEnabled?: boolean;
  onOpenCommandPalette?: () => void;
}) {
  const [clock, setClock] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setClock(formatClock(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="portal-hud-bar hidden items-center gap-4 border-t border-[var(--portal-border)] px-4 py-1.5 sm:flex">
      <LedgerPortalHudGate enabled={ledgerHudGateEnabled}>
        {facadePortal.hudChannelLabel}
      </LedgerPortalHudGate>
      <span className="text-[color-mix(in_srgb,var(--scorp-muted)_90%,transparent)]">SECTEUR · OUTILS</span>
      {onOpenCommandPalette ? (
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="font-portal-mono text-[10px] text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
        >
          Recherche · Ctrl+K
        </button>
      ) : null}
      <PortalFieldModeToggle />
      <PortalRecentsBar />
      <PortalChronoHeader />
      {clock ? (
        <span className="ml-auto tabular-nums text-[var(--portal-cyber-accent-dim)]">{clock}</span>
      ) : null}
    </div>
  );
}