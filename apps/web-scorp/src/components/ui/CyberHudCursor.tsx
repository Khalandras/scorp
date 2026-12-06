"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const LERP = 0.22;
const INTERACTIVE = 'a, button, [role="button"], input[type="submit"], input[type="button"]';

export function CyberHudCursor() {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const pos = useRef({ x: 0, y: 0 });
  const hovering = useRef(false);
  const raf = useRef(0);

  useEffect(() => {
    if (reduce) return;
    const fine = window.matchMedia("(pointer: fine)");
    const apply = () => setEnabled(fine.matches);
    apply();
    fine.addEventListener("change", apply);
    return () => fine.removeEventListener("change", apply);
  }, [reduce]);

  useEffect(() => {
    if (!enabled || reduce) return;

    const onMove = (e: MouseEvent) => {
      target.current = { x: e.clientX, y: e.clientY };
      const el = document.elementFromPoint(e.clientX, e.clientY);
      hovering.current = Boolean(el?.closest(INTERACTIVE));
    };

    const tick = () => {
      pos.current.x += (target.current.x - pos.current.x) * LERP;
      pos.current.y += (target.current.y - pos.current.y) * LERP;
      const ring = ringRef.current;
      const dot = dotRef.current;
      if (ring) {
        const scale = hovering.current ? 0.65 : 1;
        ring.style.transform = `translate(${pos.current.x}px, ${pos.current.y}px) translate(-50%, -50%) scale(${scale})`;
        ring.dataset.hot = hovering.current ? "1" : "0";
      }
      if (dot) {
        dot.style.transform = `translate(${pos.current.x}px, ${pos.current.y}px) translate(-50%, -50%)`;
      }
      raf.current = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    raf.current = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf.current);
    };
  }, [enabled, reduce]);

  if (!enabled || reduce) return null;

  return (
    <div className="cyber-hud-cursor" aria-hidden>
      <div ref={ringRef} className="cyber-hud-cursor__ring" />
      <div ref={dotRef} className="cyber-hud-cursor__dot" />
    </div>
  );
}