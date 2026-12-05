"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MOTION_SLOW_MS, staggerDelay } from "@/lib/motion";

export function ScrollReveal({
  children,
  className = "",
  delayMs = 0,
  staggerIndex = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  staggerIndex?: number;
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

  return (
    <div
      ref={ref}
      className={`scroll-reveal-motion transition-all ease-[var(--ease-premium)] ${
        visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
      } ${className}`}
      style={{
        transitionDuration: `${MOTION_SLOW_MS}ms`,
        transitionDelay: visible ? `${totalDelay}ms` : "0ms",
      }}
    >
      {children}
    </div>
  );
}
