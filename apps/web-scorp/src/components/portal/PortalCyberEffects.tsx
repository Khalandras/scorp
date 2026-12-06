"use client";

import { useEffect } from "react";
import { CyberHudCursor } from "@/components/ui/CyberHudCursor";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const HOLO_SELECTOR = ".portal-card--holo";

export function PortalCyberEffects({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;

    const onMove = (event: PointerEvent) => {
      const el = (event.target as HTMLElement | null)?.closest?.(HOLO_SELECTOR) as HTMLElement | null;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty("--mouse-x", `${x}%`);
      el.style.setProperty("--mouse-y", `${y}%`);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, [reduce]);

  return (
    <>
      {children}
      <CyberHudCursor />
    </>
  );
}