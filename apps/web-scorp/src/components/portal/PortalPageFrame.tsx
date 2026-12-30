import type { ReactNode } from "react";
import { ZoneEntryFade } from "@/components/ui/ZoneEntryFade";

export function PortalPageFrame({
  title,
  children,
  kicker = "Portail",
  breadcrumb,
  subtitle,
  proseSurface = false,
}: {
  title: string;
  children: React.ReactNode;
  kicker?: string;
  breadcrumb?: ReactNode;
  subtitle?: ReactNode;
  proseSurface?: boolean;
}) {
  return (
    <div className="portal-page-frame mx-auto w-full max-w-[1800px] px-fib-3 pb-fib-3 pt-0 md:pb-fib-4">
      {breadcrumb ? (
        <nav className="mb-fib-2 text-fib-sm text-[var(--scorp-muted)]">{breadcrumb}</nav>
      ) : null}
      <ZoneEntryFade>
        <div className="portal-hud-bracket portal-page-title-scan">
          <p className="portal-signal-label mb-0">{kicker}</p>
          <h1 className="font-display mt-1.5 text-2xl text-white">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-[var(--scorp-muted)]">{subtitle}</p> : null}
        </div>
      </ZoneEntryFade>
      <div className={proseSurface ? "portal-prose-surface mt-fib-2" : "mt-fib-2"}>{children}</div>
    </div>
  );
}