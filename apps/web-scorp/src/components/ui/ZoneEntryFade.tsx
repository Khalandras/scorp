"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const SESSION_KEY = "scorp-portal-zone-fade";

export function ZoneEntryFade({
  children,
  className = "",
  segment = "portal",
}: {
  children: ReactNode;
  className?: string;
  /** Préfixe de route pour ignorer le fade sur navigations internes. */
  segment?: string;
}) {
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const [skipFade, setSkipFade] = useState(false);

  useEffect(() => {
    if (reduce || typeof window === "undefined") return;
    const active = pathname.startsWith(`/${segment}`);
    if (!active) return;
    const seen = sessionStorage.getItem(SESSION_KEY) === "1";
    if (seen) setSkipFade(true);
    else sessionStorage.setItem(SESSION_KEY, "1");
  }, [pathname, reduce, segment]);

  const fadeClass = reduce || skipFade ? "" : "zone-entry-fade";
  return <div className={`${fadeClass} ${className}`.trim()}>{children}</div>;
}