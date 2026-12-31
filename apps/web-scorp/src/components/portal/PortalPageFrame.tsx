import type { ReactNode } from "react";
import { ZoneEntryFade } from "@/components/ui/ZoneEntryFade";

export function PortalPageFrame({
  title,
  children,
  kicker = "Portail",
  breadcrumb,
  subtitle,
  proseSurface = false,
  headingLayout = "stacked",
}: {
  title: string;
  children: React.ReactNode;
  kicker?: string;
  breadcrumb?: ReactNode;
  subtitle?: ReactNode;
  proseSurface?: boolean;
  headingLayout?: "stacked" | "inline";
}) {
  return (
    <div className="portal-page-frame mx-auto w-full max-w-[1800px] px-fib-3 pb-fib-3 pt-0 md:pb-fib-4">
      {breadcrumb ? (
        <nav className="mb-fib-2 text-fib-sm text-[var(--scorp-muted)]">{breadcrumb}</nav>
      ) : null}
      <ZoneEntryFade>
        <div className="portal-hud-bracket portal-page-title-scan">
          {headingLayout === "inline" ? (
            <div className="portal-page-title-inline flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="portal-signal-label mb-0 shrink-0">{kicker}</span>
              <span className="portal-page-title-inline__sep shrink-0 text-[var(--scorp-muted)]" aria-hidden>
                ·
              </span>
              <h1 className="font-display min-w-0 text-xl text-white md:text-2xl">{title}</h1>
            </div>
          ) : (
            <>
              <p className="portal-signal-label mb-0">{kicker}</p>
              <h1 className="font-display mt-1.5 text-2xl text-white">{title}</h1>
            </>
          )}
          {subtitle ? <p className="mt-1 text-sm text-[var(--scorp-muted)]">{subtitle}</p> : null}
        </div>
      </ZoneEntryFade>
      <div className={proseSurface ? "portal-prose-surface mt-fib-2" : "mt-fib-2"}>{children}</div>
    </div>
  );
}