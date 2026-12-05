"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function usePortalRoutePulseKey(): string | null {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const prev = useRef(pathname);
  const [pulseKey, setPulseKey] = useState<string | null>(null);

  useEffect(() => {
    if (reduce) return;
    if (prev.current !== pathname) {
      setPulseKey(pathname);
      prev.current = pathname;
      const t = window.setTimeout(() => setPulseKey(null), 220);
      return () => window.clearTimeout(t);
    }
    prev.current = pathname;
  }, [pathname, reduce]);

  return pulseKey;
}