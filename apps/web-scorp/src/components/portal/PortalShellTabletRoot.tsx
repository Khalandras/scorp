"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { usePortalShellMotionPrefs } from "@/components/portal/PortalShellMotionContext";
import { usePortalShellTabletClass } from "@/components/portal/PortalShellTabletClass";

export function PortalShellTabletRoot({
  children,
  ssrTablet = false,
}: {
  children: ReactNode;
  ssrTablet?: boolean;
}) {
  const tabletClass = usePortalShellTabletClass();
  const tabletUi = ssrTablet || Boolean(tabletClass);
  const pathname = usePathname() ?? "";
  const adminRoute = pathname.startsWith("/admin");
  const { userMotionEnabled } = usePortalShellMotionPrefs();
  const motionFrozen = !userMotionEnabled;
  return (
    <div
      className={`portal-shell portal-shell--cyber flex min-h-screen min-w-0 flex-col overflow-x-hidden${tabletUi ? " portal-shell--tablet" : ""}${motionFrozen ? " portal-shell--motion-frozen" : ""}`}
    >
      <div className="portal-shell-peripheral-motion" aria-hidden />
      {children}
      {tabletUi && !adminRoute ? (
        <footer className="portal-shell-tablet-footer border-t border-[var(--portal-border)] px-3 py-2 text-center text-[10px] uppercase tracking-widest text-[var(--scorp-muted)]">
          S·CORP · Cabinet d&apos;Avocats &amp; Associés · Système sécurisé · Tablet view
        </footer>
      ) : null}
    </div>
  );
}