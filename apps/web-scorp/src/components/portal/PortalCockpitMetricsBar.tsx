"use client";

import Link from "next/link";
import { PortalAnimatedNumber, PortalPulseDot } from "@/components/motion/PortalMotionPrimitives";
import type { PortalCockpitMetrics } from "@/lib/portal/cockpit-metrics";

function Metric({
  href,
  label,
  value,
  pulse,
}: {
  href: string;
  label: string;
  value: number;
  pulse?: boolean;
}) {
  return (
    <Link
      href={href}
      className="portal-card portal-card--holo flex items-center justify-between gap-2 p-4"
    >
      <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
      <span className="flex items-center gap-2 font-display text-xl text-white">
        {pulse && value > 0 ? <PortalPulseDot /> : null}
        <PortalAnimatedNumber value={value} />
      </span>
    </Link>
  );
}

export function PortalCockpitMetricsBar({
  metrics,
  accountClaimsHref,
  b2bHref,
}: {
  metrics: PortalCockpitMetrics;
  /** Revue cabinet des accréditations ; absent = tuile masquée */
  accountClaimsHref?: string | null;
  b2bHref: string;
}) {
  return (
    <div className="mb-5 grid grid-flow-row-dense gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <Metric href="/portal/inbox" label="Inbox en attente" value={metrics.waitingInboxCount} pulse />
      <Metric href="/portal/matters?status=OPEN" label="Échéances 7 j" value={metrics.urgentDeadlinesCount} />
      <Metric href="/portal/matters?assigned=all" label="Sans lead" value={metrics.unassignedMattersCount} />
      <Metric href={b2bHref} label="B2B en cours" value={metrics.pendingB2bCount} />
      {accountClaimsHref ? (
        <Metric
          href={accountClaimsHref}
          label="Demandes accès"
          value={metrics.pendingAccountClaimsCount}
          pulse
        />
      ) : null}
    </div>
  );
}