"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const START = "portal-nav-start";
const END = "portal-nav-end";

export function emitPortalNavStart() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(START));
}

export function emitPortalNavEnd() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(END));
}

export function PortalRouteProgressBar() {
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (reduce) return;
    setActive(false);
    setWidth(100);
  }, [pathname, reduce]);

  useEffect(() => {
    if (reduce) return;
    const onStart = () => {
      setActive(true);
      setWidth(12);
      const t = window.setTimeout(() => setWidth(72), 40);
      return () => window.clearTimeout(t);
    };
    const onEnd = () => {
      setWidth(100);
      const t = window.setTimeout(() => setActive(false), 180);
      return () => window.clearTimeout(t);
    };
    const startHandler = () => {
      onStart();
    };
    const endHandler = () => onEnd();
    window.addEventListener(START, startHandler);
    window.addEventListener(END, endHandler);
    return () => {
      window.removeEventListener(START, startHandler);
      window.removeEventListener(END, endHandler);
    };
  }, [reduce]);

  if (reduce || !active) return null;

  return (
    <div
      className="pointer-events-none fixed left-0 top-0 z-[100] h-0.5 w-full overflow-hidden"
      aria-hidden
    >
      <div
        className="h-full bg-gradient-to-r from-[var(--portal-cyber-accent)] via-[var(--scorp-gold)] to-[var(--portal-cyber-accent)] transition-[width] duration-300 ease-out"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}