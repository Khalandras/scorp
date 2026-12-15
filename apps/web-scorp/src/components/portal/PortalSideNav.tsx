"use client";

import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { usePathname } from "next/navigation";
import type { PortalNavItem } from "@/lib/portal-nav";
import { PortalToolIcon } from "@/components/portal/PortalToolIcon";
import { usePortalRoutePulseKey } from "@/components/portal/PortalRoutePulse";
import { PortalNavPill } from "@/components/motion/PortalMotionPrimitives";

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PortalSideNav({ items }: { items: PortalNavItem[] }) {
  const pathname = usePathname();
  const pulseKey = usePortalRoutePulseKey();

  return (
    <nav className="font-portal-mono flex flex-col gap-1 py-2" aria-label="Outils du portail">
      {items.map((item) => {
        const active = isActive(pathname, item.href, item.exact);
        const pulse = pulseKey === item.href || (pulseKey !== null && isActive(pulseKey, item.href, item.exact));
        return (
          <PortalTransitionLink
            key={item.href}
            href={item.href}
            prefetch={true}
            title={item.label}
            className={`scorp-focus-ring relative flex items-center gap-3 rounded py-2 pr-3 pl-3 text-sm transition-colors ${
              active
                ? "text-[var(--portal-cyber-accent)]"
                : "text-[var(--scorp-muted)] hover:bg-[color-mix(in_srgb,var(--portal-cyber-accent)_6%,transparent)] hover:text-[var(--portal-cyber-accent)]"
            } ${pulse ? "portal-nav-link--pulse" : ""}`}
          >
            {active ? <PortalNavPill layoutId="portal-side-nav" /> : null}
            {item.tool ? (
              <span className="relative z-[1] shrink-0 text-[var(--portal-cyber-accent-dim)]">
                <PortalToolIcon kind={item.tool} className="h-4 w-4" />
              </span>
            ) : null}
            <span className="portal-side-nav-label relative z-[1] min-w-0 flex-1">{item.label}</span>
            {item.badge != null && item.badge > 0 ? (
              <span className="portal-nav-badge ml-auto shrink-0 tabular-nums">{item.badge}</span>
            ) : null}
          </PortalTransitionLink>
        );
      })}
    </nav>
  );
}