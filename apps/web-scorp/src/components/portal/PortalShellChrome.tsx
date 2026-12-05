"use client";

import type { PortalNavItem } from "@/lib/portal-nav";
import { PortalBootSequence } from "@/components/portal/PortalBootSequence";
import { PortalNavDrawer } from "@/components/portal/PortalNavDrawer";
import { PortalSideNav } from "@/components/portal/PortalSideNav";

export function PortalShellChrome({
  children,
  navItems,
}: {
  children: React.ReactNode;
  navItems: PortalNavItem[];
}) {
  return (
    <>
      <PortalBootSequence />
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-0 px-4 md:gap-8">
      <aside className="portal-chrome-scanlines relative hidden w-52 shrink-0 border-r border-[var(--portal-border)] py-8 md:block">
        <PortalSideNav items={navItems} />
      </aside>
      <div className="min-w-0 flex-1 py-6 md:py-8">
        <div className="mb-4 md:hidden">
          <PortalNavDrawer items={navItems} />
        </div>
        {children}
      </div>
    </div>
    </>
  );
}
