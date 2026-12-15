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
    <div className="mx-auto max-w-6xl pb-6 pt-0">
      {breadcrumb ? <nav className="mb-3 text-sm text-[var(--scorp-muted)]">{breadcrumb}</nav> : null}
      <ZoneEntryFade>
        <div className="portal-hud-bracket portal-page-title-scan">
          <p className="portal-signal-label">{kicker}</p>
          <h1 className="font-display mt-1.5 text-2xl text-white">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-[var(--scorp-muted)]">{subtitle}</p> : null}
        </div>
      </ZoneEntryFade>
      <div className={proseSurface ? "portal-prose-surface mt-4" : "mt-4"}>{children}</div>
    </div>
  );
}