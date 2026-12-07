"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ScorpHeaderAccount } from "@/components/public/ScorpHeaderAccount";
import { PortalHudBar } from "@/components/portal/PortalHudBar";
import { PortalNavMetricsProvider } from "@/components/portal/PortalNavMetricsProvider";
import { PortalShellChrome } from "@/components/portal/PortalShellChrome";
import { brand } from "@/content/brand";
import type { PortalNavItem } from "@/lib/portal-nav";

type Account = {
  displayName: string;
  imageUrl: string | null;
  profileHref: string;
};

export function PortalShellClient({
  children,
  navItems,
  account,
  ledgerHudGateEnabled,
  ledgerAccess,
}: {
  children: React.ReactNode;
  navItems: PortalNavItem[];
  account: Account | null;
  ledgerHudGateEnabled: boolean;
  ledgerAccess: boolean;
}) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  return (
    <div className="portal-shell portal-shell--cyber flex min-h-screen flex-col">
      <header className="portal-chrome-scanlines relative border-b border-[var(--portal-border)] scorp-header-gold-bar">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/portal" className="font-display text-lg text-[var(--scorp-text)]">
            {brand.shortName}
            <span className="text-[var(--scorp-gold)]">.</span>
            <span className="ml-2 text-xs font-sans uppercase tracking-widest text-[var(--scorp-muted)]">
              Portail
            </span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]">
              Vitrine
            </Link>
            {account ? <ScorpHeaderAccount {...account} /> : null}
          </nav>
        </div>
        <PortalHudBar ledgerHudGateEnabled={ledgerHudGateEnabled} onOpenCommandPalette={openPalette} />
      </header>
      <main className="flex flex-1 flex-col">
        <PortalNavMetricsProvider baseItems={navItems}>
          {(badgedNav) => (
            <PortalShellChrome
              navItems={badgedNav}
              ledgerAccess={ledgerAccess}
              paletteOpen={paletteOpen}
              onPaletteOpen={openPalette}
              onPaletteClose={closePalette}
            >
              {children}
            </PortalShellChrome>
          )}
        </PortalNavMetricsProvider>
      </main>
    </div>
  );
}