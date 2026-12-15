"use client";

import type { CommandPaletteTool, PortalNavItem } from "@/lib/portal-nav";
import { PortalBootSequence } from "@/components/portal/PortalBootSequence";
import { PortalNavDrawer } from "@/components/portal/PortalNavDrawer";
import { PortalSideNav } from "@/components/portal/PortalSideNav";
import { PortalRouteProgressBar } from "@/components/portal/PortalRouteProgressBar";
import {
  PortalCommandPalette,
  usePortalCommandPaletteHotkey,
} from "@/components/portal/PortalCommandPalette";
import { PortalMotionProvider } from "@/components/motion/PortalMotionPrimitives";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function PortalShellChrome({
  children,
  navItems,
  ledgerAccess,
  commandPaletteTools,
  paletteOpen,
  onPaletteOpen,
  onPaletteClose,
}: {
  children: React.ReactNode;
  navItems: PortalNavItem[];
  ledgerAccess?: boolean;
  commandPaletteTools: CommandPaletteTool[];
  paletteOpen: boolean;
  onPaletteOpen: () => void;
  onPaletteClose: () => void;
}) {
  usePortalCommandPaletteHotkey(onPaletteOpen);
  const pathname = usePathname();
  const [tabletNavExpanded, setTabletNavExpanded] = useState(false);

  useEffect(() => {
    setTabletNavExpanded(false);
  }, [pathname]);

  return (
    <PortalMotionProvider>
      <PortalRouteProgressBar />
      <PortalBootSequence />
      <PortalCommandPalette
        open={paletteOpen}
        onClose={onPaletteClose}
        ledgerAccess={ledgerAccess}
        staticTools={commandPaletteTools}
      />
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-0 px-4 md:gap-4">
        {tabletNavExpanded ? (
          <button
            type="button"
            className="scorp-drawer-backdrop fixed inset-0 z-50 hidden bg-black/40 md:block lg:hidden"
            aria-label="Replier le menu"
            onClick={() => setTabletNavExpanded(false)}
          />
        ) : null}
        <aside
          className={`portal-chrome-scanlines portal-shell-aside relative hidden shrink-0 border-r border-[var(--portal-border)] pt-3 pb-6 md:block md:w-14 lg:w-56 ${
            tabletNavExpanded ? "portal-shell-aside--expanded" : ""
          }`}
        >
          <div className="mb-2 hidden px-1 md:flex lg:hidden">
            <button
              type="button"
              className="scorp-focus-ring w-full rounded border border-[var(--portal-border)] px-2 py-1.5 text-[10px] text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
              onClick={() => setTabletNavExpanded((v) => !v)}
            >
              {tabletNavExpanded ? "Replier le menu" : "Déplier le menu"}
            </button>
          </div>
          <div onClick={() => tabletNavExpanded && setTabletNavExpanded(false)} role="presentation">
            <PortalSideNav items={navItems} />
          </div>
        </aside>
        <div className="min-w-0 flex-1 pt-3 pb-6">
          <div className="mb-4 flex items-center gap-2 md:hidden">
            <PortalNavDrawer items={navItems} />
            <button
              type="button"
              className="font-portal-mono min-h-[34px] rounded border border-[var(--portal-border)] px-2.5 text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
              onClick={onPaletteOpen}
            >
              Ctrl+K
            </button>
          </div>
          {children}
        </div>
      </div>
    </PortalMotionProvider>
  );
}