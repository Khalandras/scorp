"use client";

import { useEffect, useRef, useState } from "react";
import { facadeStats } from "@/content/facade";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const DURATION_COUNT_MS = 2200;
const STAGGER_MS = 180;
const START_DELAY_MS = 120;

type StatMotion = "counter" | "fade" | "none";

function motionFor(value: string): StatMotion {
  if (value === "24h") return "none";
  if (value === "3") return "fade";
  return "counter";
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function parseCounterTarget(value: string): number | null {
  const m = value.match(/^(\d+)/);
  return m ? Number(m[1]) : null;
}

function StatValue({
  value,
  label,
  index,
  reduce,
}: {
  value: string;
  label: string;
  index: number;
  reduce: boolean;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const mode = motionFor(value);
  const counterTarget = parseCounterTarget(value);

  const [display, setDisplay] = useState(() => {
    if (reduce || mode === "none" || mode === "fade") return value;
    return "1+";
  });
  const [fadeIn, setFadeIn] = useState(reduce || mode !== "fade");

  useEffect(() => {
    if (reduce) {
      setDisplay(value);
      setFadeIn(true);
      return;
    }
    if (mode === "none") return;

    const el = ref.current;
    if (!el) return;

    let started = false;
    let timeoutId = 0;
    const delayMs = START_DELAY_MS + index * STAGGER_MS;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || started) return;
        started = true;

        if (mode === "fade") {
          timeoutId = window.setTimeout(() => setFadeIn(true), delayMs);
          return;
        }

        if (mode === "counter" && counterTarget != null) {
          timeoutId = window.setTimeout(() => {
            const t0 = performance.now();
            const tick = (now: number) => {
              const t = Math.min(1, (now - t0) / DURATION_COUNT_MS);
              const eased = easeInOutCubic(t);
              const n = Math.max(1, Math.round(counterTarget * eased));
              setDisplay(`${n}+`);
              if (t < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }, delayMs);
        }
      },
      { threshold: 0.25 },
    );

    obs.observe(el);
    return () => {
      obs.disconnect();
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [counterTarget, index, mode, reduce, value]);

  const valueClass =
    mode === "fade"
      ? `font-display text-4xl text-[var(--scorp-gold)] md:text-5xl scorp-stat-fade${fadeIn ? " scorp-stat-fade--in" : ""}`
      : "font-display text-4xl text-[var(--scorp-gold)] md:text-5xl";

  const indicatorRef = `INDICATEUR · ${String(index + 1).padStart(2, "0")}`;

  return (
    <li
      ref={ref}
      className="scorp-hud-panel scorp-hud-interactive scorp-hud-chroma-hover scorp-hud-chamfer p-5 text-center sm:text-left"
    >
      <p className="scorp-hud-pole-label mb-3">{indicatorRef}</p>
      <p className={valueClass}>{mode === "counter" ? display : value}</p>
      <p className="mt-2 text-sm text-[var(--scorp-muted)]">{label}</p>
    </li>
  );
}

export function StatsStripAnimated() {
  const reduce = useReducedMotion();

  return (
    <ul className="scorp-panel-readout grid gap-4 border-y border-[var(--scorp-border)] py-7 md:py-8 sm:grid-cols-3 sm:gap-5">
      {facadeStats.map((s, i) => (
        <StatValue key={s.label} value={s.value} label={s.label} index={i} reduce={reduce} />
      ))}
    </ul>
  );
}
