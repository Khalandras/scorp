"use client";

import { useEffect, useState } from "react";
import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";
import { facadeIntro } from "@/content/facade";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const CHAR_MS = 24;

export function VitrineIntroHandshake() {
  const { phase } = useVitrineIntro();
  const reduce = useReducedMotion();
  const [visibleChars, setVisibleChars] = useState(0);
  const line = facadeIntro.handshakeLine;
  const active = phase === "handshake" || phase === "reveal";

  useEffect(() => {
    if (!active || reduce) {
      setVisibleChars(line.length);
      return;
    }
    setVisibleChars(0);
    const timers: number[] = [];
    for (let i = 1; i <= line.length; i += 1) {
      timers.push(window.setTimeout(() => setVisibleChars(i), i * CHAR_MS));
    }
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [active, reduce, line.length]);

  if (!active) return null;

  const text = reduce ? line : line.slice(0, visibleChars);

  return (
    <div className="scorp-intro-overlay pointer-events-none" aria-hidden>
      <p className="scorp-intro-handshake">{text}</p>
    </div>
  );
}
