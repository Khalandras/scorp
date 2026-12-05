"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const MIN_INTERVAL_MS = 5000;

export function VitrineNavGlitch() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [flash, setFlash] = useState(false);
  const first = useRef(true);
  const lastFlash = useRef(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) return;
    const now = Date.now();
    if (now - lastFlash.current < MIN_INTERVAL_MS) return;
    lastFlash.current = now;
    setFlash(true);
    const t = window.setTimeout(() => setFlash(false), 380);
    return () => window.clearTimeout(t);
  }, [pathname, reduce]);

  if (!flash) return null;

  return (
    <>
      <div className="scorp-nav-glitch-flash" aria-hidden />
      <div className="scorp-nav-glitch-chroma scorp-nav-glitch-chroma--r" aria-hidden />
      <div className="scorp-nav-glitch-chroma scorp-nav-glitch-chroma--b" aria-hidden />
    </>
  );
}
