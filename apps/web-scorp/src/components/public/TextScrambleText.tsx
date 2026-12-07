"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const GLYPHS = "#/01·$X§Ω".split("");

function scrambleFrame(text: string, progress: number): string {
  const locked = Math.floor(progress * text.length);
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] ?? "";
    if (ch === " ") {
      out += " ";
      continue;
    }
    if (i < locked) {
      out += ch;
    } else {
      out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? "#";
    }
  }
  return out;
}

export function TextScrambleText({
  text,
  className = "",
  durationMs = 380,
}: {
  text: string;
  className?: string;
  durationMs?: number;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const hasPlayed = useRef(false);
  const rafRef = useRef(0);
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reduced) {
      setDisplay(text);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const startAnim = () => {
      if (hasPlayed.current) return;
      hasPlayed.current = true;
      const start = performance.now();

      const tick = (now: number) => {
        const elapsed = now - start;
        const p = Math.min(1, elapsed / durationMs);
        setDisplay(p >= 1 ? text : scrambleFrame(text, p));
        if (p < 1) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    };

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          startAnim();
          obs.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    obs.observe(el);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [reduced, text, durationMs]);

  if (reduced) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}