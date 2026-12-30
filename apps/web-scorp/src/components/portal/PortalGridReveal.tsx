"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePortalShellSkipMotion } from "@/components/portal/PortalShellMotionContext";
import { useScorpPortalSkipMotion } from "@/lib/portal/use-scorp-portal-skip-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const REVEAL_FALLBACK_MS = 120;

export function PortalGridReveal({
  children,
  className = "",
  skipReveal,
}: {
  children: ReactNode;
  className?: string;
  /** Prioritaire sur le contexte (ex. prop SSR tablette). */
  skipReveal?: boolean;
}) {
  const reduce = useReducedMotion();
  const shellSkip = usePortalShellSkipMotion();
  const hookSkip = useScorpPortalSkipMotion();
  const skipMotion = skipReveal !== undefined ? skipReveal : shellSkip || hookSkip;
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => reduce || skipMotion);

  useEffect(() => {
    if (reduce || skipMotion) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      setVisible(true);
    };

    const fallback = window.setTimeout(reveal, REVEAL_FALLBACK_MS);

    const obs = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          reveal();
          obs.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: "48px" },
    );
    obs.observe(el);

    return () => {
      window.clearTimeout(fallback);
      obs.disconnect();
    };
  }, [reduce, skipMotion]);

  return (
    <div
      ref={ref}
      className={`${className} transition-all duration-700 ease-out ${
        visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`}
    >
      {children}
    </div>
  );
}