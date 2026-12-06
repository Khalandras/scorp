"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const LERP = 0.42;
const SNAP_PX = 0.1;
const INTERACTIVE = 'a, button, [role="button"], input[type="submit"], input[type="button"]';

function placeAt(el: HTMLElement, x: number, y: number) {
  el.style.transform = `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -50%, 0)`;
}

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
      const dx = target.current.x - pos.current.x;
      const dy = target.current.y - pos.current.y;
      if (Math.hypot(dx, dy) < SNAP_PX) {
        pos.current.x = target.current.x;
        pos.current.y = target.current.y;
      }
      const x = pos.current.x;
      const y = pos.current.y;
      const ring = ringRef.current;
      const dot = dotRef.current;
      if (dot) {
        placeAt(dot, x, y);
      }
      if (ring) {
        placeAt(ring, x, y);
        ring.dataset.hot = hovering.current ? "1" : "0";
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
      <div ref={ringRef} className="cyber-hud-cursor__ring">
        <span className="cyber-hud-cursor__ring-inner" />
      </div>
      <div ref={dotRef} className="cyber-hud-cursor__dot" />
    </div>
  );
}