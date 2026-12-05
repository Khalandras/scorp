"use client";

import { useEffect, useState } from "react";
import { facadePortal } from "@/content/facade";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const STORAGE_KEY = "scorp-portal-splash-seen";

export function PortalConfidentialSplash() {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduce) return;
    try {
      if (sessionStorage.getItem(STORAGE_KEY)) return;
      setVisible(true);
      sessionStorage.setItem(STORAGE_KEY, "1");
      const t = window.setTimeout(() => setVisible(false), 420);
      return () => window.clearTimeout(t);
    } catch {
      /* sessionStorage indisponible */
    }
  }, [reduce]);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--portal-bg)_92%,black)]"
      role="status"
      aria-live="polite"
    >
      <p className="font-display text-xl tracking-wide text-[var(--scorp-gold)]">{facadePortal.welcomeSuffix}</p>
    </div>
  );
}
