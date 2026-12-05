"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MOTION_SLOW_MS, staggerDelay } from "@/lib/motion";

export function HudScrollReveal({
  children,
  className = "",
  delayMs = 0,
  staggerIndex = 0,
  scan = false,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  staggerIndex?: number;
  scan?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const totalDelay = staggerDelay(staggerIndex, delayMs);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) setVisible(true);
      },
      { rootMargin: "-5% 0px", threshold: 0.08 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const scanInnerClass = scan
    ? `scorp-section-scan-once ${visible ? "is-visible" : ""}`
    : undefined;

  return (
    <div
      ref={ref}
      className={`scorp-hud-scroll-reveal ${visible ? "is-visible" : ""} ${className}`}
      style={{
        transitionDuration: `${MOTION_SLOW_MS}ms`,
        transitionDelay: visible ? `${totalDelay}ms` : "0ms",
      }}
    >
      {scanInnerClass ? <div className={scanInnerClass}>{children}</div> : children}
    </div>
  );
}
