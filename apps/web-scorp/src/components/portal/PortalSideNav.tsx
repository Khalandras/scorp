"use client";

import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { usePathname } from "next/navigation";
import type { PortalNavItem, PortalNavSection } from "@/lib/portal-nav";
import { PortalToolIcon } from "@/components/portal/PortalToolIcon";
import { usePortalRoutePulseKey } from "@/components/portal/PortalRoutePulse";

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  items,
  collapsed,
  pathname,
  pulseKey,
}: {
  items: PortalNavItem[];
  collapsed: boolean;
  pathname: string;
  pulseKey: string | null;
}) {
  return (
    <>
      {items.map((item) => {
        const active = isActive(pathname, item.href, item.exact);
        const pulse =
          pulseKey === item.href || (pulseKey !== null && isActive(pulseKey, item.href, item.exact));
        return (
          <PortalTransitionLink
            key={item.href}
            href={item.href}
            prefetch={true}
            title={collapsed ? item.label : undefined}
            className={`scorp-focus-ring flex min-w-0 items-center gap-fib-2 rounded-fib-1 py-fib-1 pr-fib-2 pl-fib-2 text-fib-sm transition-colors ${
              collapsed ? "justify-center px-2" : ""
            } ${
              active
                ? "portal-nav-active-cyber"
                : "text-[var(--scorp-muted)] hover:bg-[color-mix(in_srgb,var(--portal-cyber-accent)_6%,transparent)] hover:text-[var(--portal-cyber-accent)]"
            } ${pulse ? "portal-nav-link--pulse" : ""}`}
          >
            <span className="relative shrink-0 text-[var(--portal-cyber-accent-dim)]">
              <PortalToolIcon kind={item.tool ?? "home"} className="h-4 w-4" />
              {collapsed && item.badge ? (
                <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[var(--scorp-gold)]" aria-hidden />
              ) : null}
            </span>
            {collapsed ? (
              <span className="sr-only">{item.label}</span>
            ) : (
              <span className="truncate" title={item.label}>
                {item.label}
              </span>
            )}
            {item.badge ? (
              <span
                className={
                  collapsed
                    ? "sr-only"
                    : "ml-auto flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[var(--scorp-gold)] px-1 text-[10px] tabular-nums text-black"
                }
              >
                {item.badge > 9 ? "9+" : item.badge}
                <span className="sr-only"> à voir</span>
              </span>
            ) : null}
          </PortalTransitionLink>
        );
      })}
    </>
  );
}

export function PortalSideNav({
  sections,
  items,
  collapsed = false,
}: {
  sections?: PortalNavSection[];
  items?: PortalNavItem[];
  collapsed?: boolean;
}) {
  const pathname = usePathname() ?? "";
  const pulseKey = usePortalRoutePulseKey();
  const flat = items ?? sections?.flatMap((s) => s.items) ?? [];

  if (sections?.length && !collapsed) {
    return (
      <nav className="font-portal-mono flex flex-col gap-3 py-2" aria-label="Outils du portail">
        {sections.map((section) => (
          <div key={section.id}>
            <p className="portal-signal-label mb-1 px-3 text-[9px] text-[var(--portal-cyber-accent-dim)]">
              {section.label}
            </p>
            <div className="flex flex-col gap-0.5">
              <NavLinks
                items={section.items}
                collapsed={false}
                pathname={pathname}
                pulseKey={pulseKey}
              />
            </div>
          </div>
        ))}
      </nav>
    );
  }

  return (
    <nav className="font-portal-mono flex flex-col gap-1 py-2" aria-label="Outils du portail">
      <NavLinks items={flat} collapsed={collapsed} pathname={pathname} pulseKey={pulseKey} />
    </nav>
  );
}