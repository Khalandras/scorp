"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { labelFromPortalPath, pushPortalRecent } from "@/lib/portal/portal-recents";

export function PortalRouteRecentsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname?.startsWith("/portal") && !pathname?.startsWith("/admin")) return;
    pushPortalRecent({ href: pathname, label: labelFromPortalPath(pathname) });
  }, [pathname]);

  return null;
}