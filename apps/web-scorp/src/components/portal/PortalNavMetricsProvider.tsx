"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PortalNavItem } from "@/lib/portal-nav";
import type { PortalCockpitMetrics } from "@/lib/portal/cockpit-metrics";

const POLL_MS = 8000;

function mergeNavBadges(
  items: PortalNavItem[],
  metrics: PortalCockpitMetrics | null,
): PortalNavItem[] {
  if (!metrics) return items;
  return items.map((item) => {
    if (item.href === "/portal/inbox" && metrics.waitingInboxCount > 0) {
      return { ...item, badge: metrics.waitingInboxCount };
    }
    if (item.href === "/portal/tools/contracts" && metrics.pendingB2bCount > 0) {
      return { ...item, badge: metrics.pendingB2bCount };
    }
    if (item.href === "/portal/matters" && metrics.urgentDeadlinesCount > 0) {
      return { ...item, badge: metrics.urgentDeadlinesCount };
    }
    const { badge: _b, ...rest } = item;
    return rest;
  });
}

export function PortalNavMetricsProvider({
  baseItems,
  children,
}: {
  baseItems: PortalNavItem[];
  children: (navItems: PortalNavItem[]) => React.ReactNode;
}) {
  const [metrics, setMetrics] = useState<PortalCockpitMetrics | null>(null);

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await fetch("/api/portal/cockpit-metrics", { credentials: "include" });
      if (!res.ok) return;
      const data = (await res.json()) as PortalCockpitMetrics;
      setMetrics(data);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void fetchMetrics();
    const id = window.setInterval(() => {
      if (document.hidden) return;
      void fetchMetrics();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [fetchMetrics]);

  const navItems = useMemo(() => mergeNavBadges(baseItems, metrics), [baseItems, metrics]);

  return <>{children(navItems)}</>;
}