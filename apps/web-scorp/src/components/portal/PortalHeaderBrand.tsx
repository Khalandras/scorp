"use client";

import Link from "next/link";
import { ScorpLogo } from "@/components/public/ScorpLogo";
import { usePortalShellSkipMotion } from "@/components/portal/PortalShellMotionContext";

export function PortalHeaderBrand() {
  const skipMotion = usePortalShellSkipMotion();

  return (
    <Link
      href="/portal"
      className="portal-header-brand scorp-focus-ring min-w-0 shrink hover:opacity-95"
    >
      <span className="portal-header-lockup inline-flex min-w-0 items-center gap-2">
        <ScorpLogo variant="header" animate={!skipMotion} className="portal-header-logo" />
        <span className="hidden text-xs font-sans uppercase tracking-widest text-[var(--scorp-muted)] min-[640px]:inline">
          · Portail
        </span>
      </span>
      <span className="portal-header-confidential mt-0.5 hidden text-[9px] font-sans uppercase tracking-[0.2em] text-[color-mix(in_srgb,var(--scorp-gold)_75%,var(--scorp-muted))] min-[768px]:block">
        Portail confidentiel
      </span>
    </Link>
  );
}