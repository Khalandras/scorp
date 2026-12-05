"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PublicNavLink } from "@/components/public/PublicNavLink";
import { PublicNavMobile } from "@/components/public/PublicNavMobile";
import { ScrollProgress } from "@/components/public/ScrollProgress";
import { VitrineStatusBar } from "@/components/public/VitrineStatusBar";
import { VitrineStatusTicker } from "@/components/public/VitrineStatusTicker";
import { ScorpHeaderAccount, type ScorpHeaderAccountProps } from "@/components/public/ScorpHeaderAccount";
import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";
import { ScorpLogo } from "@/components/public/ScorpLogo";
import { facadeLabels } from "@/content/facade";

const nav = [
  { href: "/expertises", label: "Expertises" },
  { href: "/cabinet", label: "Le cabinet" },
  { href: "/honoraires", label: "Honoraires" },
  { href: "/contact", label: "Contact" },
];

export function PublicHeaderChrome({ account }: { account: ScorpHeaderAccountProps | null }) {
  const clientHref = account ? "/portal" : "/login";
  const { phase } = useVitrineIntro();
  const [compact, setCompact] = useState(false);
  const [compactPulse, setCompactPulse] = useState(false);
  const pulseTimeout = useRef<number | null>(null);
  const introPulseFired = useRef(false);

  useEffect(() => {
    if (phase === "sync") {
      introPulseFired.current = false;
    }
    if (phase !== "online" || introPulseFired.current) return;
    introPulseFired.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setCompactPulse(true);
    if (pulseTimeout.current) window.clearTimeout(pulseTimeout.current);
    pulseTimeout.current = window.setTimeout(() => setCompactPulse(false), 480);
  }, [phase]);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 24;
      setCompact((prev) => {
        if (next !== prev) {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return next;
          setCompactPulse(true);
          if (pulseTimeout.current) window.clearTimeout(pulseTimeout.current);
          pulseTimeout.current = window.setTimeout(() => setCompactPulse(false), 480);
        }
        return next;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (pulseTimeout.current) window.clearTimeout(pulseTimeout.current);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b border-[var(--scorp-border)] scorp-header-gold-bar backdrop-blur-md transition-[padding,background] duration-200 ${
        compactPulse ? "scorp-header-compact-pulse" : ""
      } ${compact ? "bg-[color-mix(in_srgb,var(--scorp-bg)_96%,transparent)] py-0" : "bg-[color-mix(in_srgb,var(--scorp-bg)_90%,transparent)]"}`}
    >
      <VitrineStatusBar />
      <VitrineStatusTicker />
      <div
        className={`relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 transition-[padding] duration-200 ${
          compact ? "py-3" : "py-5"
        }`}
      >
        <Link href="/" className="scorp-focus-ring transition-opacity duration-200 hover:opacity-90">
          <ScorpLogo variant="header" animate={false} />
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-[var(--scorp-muted)] md:flex">
          {nav.map((l) => (
            <PublicNavLink key={l.href} href={l.href} label={l.label} />
          ))}
          {account ? (
            <ScorpHeaderAccount {...account} />
          ) : (
            <Link href={clientHref} className="scorp-btn-ghost scorp-focus-ring px-4 py-2">
              {facadeLabels.internalSpace}
            </Link>
          )}
        </nav>
        <PublicNavMobile account={account} clientHref={clientHref} />
        <ScrollProgress />
      </div>
    </header>
  );
}
