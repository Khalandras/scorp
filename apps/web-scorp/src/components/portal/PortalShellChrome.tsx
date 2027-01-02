"use client";

import { useEffect, useMemo, useState } from "react";
import { applyNavBadges, PORTAL_NAV_BADGES_EVENT, type PortalNavBadges } from "@/lib/portal/portal-nav-badges";
import type { PortalNavSection } from "@/lib/portal-nav";
import { PortalBootSequence } from "@/components/portal/PortalBootSequence";
import { PortalNavDrawer } from "@/components/portal/PortalNavDrawer";
import { PortalSideNav } from "@/components/portal/PortalSideNav";
import { usePortalNavCollapse } from "@/components/portal/PortalNavCollapseContext";

export function PortalShellChrome({
  children,
  navSections,
  skipPortalMotion = false,
}: {
  children: React.ReactNode;
  navSections: PortalNavSection[];
  skipPortalMotion?: boolean;
}) {
  const { collapsed } = usePortalNavCollapse();
  const [badges, setBadges] = useState<PortalNavBadges>({});
  useEffect(() => {
    const onBadges = (e: Event) => setBadges((e as CustomEvent<PortalNavBadges>).detail);
    window.addEventListener(PORTAL_NAV_BADGES_EVENT, onBadges);
    return () => window.removeEventListener(PORTAL_NAV_BADGES_EVENT, onBadges);
  }, []);
  const sections = useMemo(() => applyNavBadges(navSections, badges), [navSections, badges]);
  return (
    <>
      <PortalBootSequence skip={skipPortalMotion} />
      <div className="portal-shell-container mx-auto flex w-full min-w-0 max-w-[1800px] flex-1 gap-0 px-fib-3 md:gap-fib-3">
        <aside
          className={`portal-chrome-scanlines relative hidden min-w-0 shrink-0 border-r border-[var(--portal-border)] pt-fib-2 pb-fib-3 min-[901px]:block ${
            collapsed ? "w-fib-6" : "w-[14.5rem]"
          }`}
        >
          <PortalSideNav sections={sections} collapsed={collapsed} />
        </aside>
        <div className="min-w-0 flex-[1_1_var(--fib-ratio-major)] pt-fib-1 pb-fib-2 md:pt-fib-2 md:pb-fib-3">
          <div className="mb-fib-2 min-[901px]:hidden">
            <PortalNavDrawer sections={sections} />
          </div>
          {children}
        </div>
      </div>
    </>
  );
}