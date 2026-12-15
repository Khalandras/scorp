"use client";

import Link from "next/link";
import { Suspense, useCallback, useState } from "react";
import { JpegLightboxProvider } from "@/components/portal/JpegLightboxProvider";
import { PortalQuickPeek } from "@/components/portal/PortalQuickPeek";
import { ScorpHeaderAccount } from "@/components/public/ScorpHeaderAccount";
import { PortalHudBar } from "@/components/portal/PortalHudBar";
import { PortalNavMetricsProvider } from "@/components/portal/PortalNavMetricsProvider";
import { PortalShellChrome } from "@/components/portal/PortalShellChrome";
import { PortalTabletAssistProvider } from "@/components/portal/PortalTabletAssistProvider";
import { brand } from "@/content/brand";
import type { CommandPaletteTool, PortalNavItem } from "@/lib/portal-nav";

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
  clientFacingHud = false,
  commandPaletteTools,
}: {
  children: React.ReactNode;
  navItems: PortalNavItem[];
  account: Account | null;
  ledgerHudGateEnabled: boolean;
  ledgerAccess: boolean;
  clientFacingHud?: boolean;
  commandPaletteTools: CommandPaletteTool[];
}) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  return (
    <PortalTabletAssistProvider>
    <div className="portal-shell portal-shell--cyber flex min-h-dvh flex-col">
      <header className="portal-chrome-scanlines relative border-b border-[var(--portal-border)] scorp-header-gold-bar">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/portal" className="font-display text-lg text-[var(--scorp-text)]">
            {brand.shortName}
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
        <PortalHudBar
          ledgerHudGateEnabled={ledgerHudGateEnabled}
          clientFacingHud={clientFacingHud}
          onOpenCommandPalette={openPalette}
        />
      </header>
      <main className="flex flex-1 flex-col">
        <PortalNavMetricsProvider baseItems={navItems}>
          {(badgedNav) => (
            <JpegLightboxProvider>
              <PortalShellChrome
                navItems={badgedNav}
                ledgerAccess={ledgerAccess}
                commandPaletteTools={commandPaletteTools}
                paletteOpen={paletteOpen}
                onPaletteOpen={openPalette}
                onPaletteClose={closePalette}
              >
                {children}
              </PortalShellChrome>
              <Suspense fallback={null}>
                <PortalQuickPeek />
              </Suspense>
            </JpegLightboxProvider>
          )}
        </PortalNavMetricsProvider>
      </main>
    </div>
    </PortalTabletAssistProvider>
  );
}