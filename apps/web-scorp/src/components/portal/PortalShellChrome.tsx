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
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-0 px-4 md:gap-8">
        <aside className="portal-chrome-scanlines portal-shell-aside relative hidden w-56 shrink-0 border-r border-[var(--portal-border)] py-4 md:py-5 md:block">
          <PortalSideNav items={navItems} />
        </aside>
        <div className="min-w-0 flex-1 py-4 md:py-5">
          <div className="mb-4 flex items-center gap-2 md:hidden">
            <PortalNavDrawer items={navItems} />
            <button
              type="button"
              className="font-portal-mono text-[10px] text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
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