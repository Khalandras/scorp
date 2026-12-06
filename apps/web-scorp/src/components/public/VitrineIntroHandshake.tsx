"use client";

import { useEffect, useMemo, useState } from "react";
import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";
import { facadeIntro } from "@/content/facade";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const CHAR_MS = 24;
const GLYPHS = "▓▒░/\\#01";

function randomGlyph(seed: number): string {
  return GLYPHS[Math.abs(seed) % GLYPHS.length]!;
}

function decryptTail(line: string, visibleCount: number, tick: number): string {
  const plain = line.slice(0, Math.max(0, visibleCount - 2));
  const tail = line.slice(Math.max(0, visibleCount - 2), visibleCount);
  const scrambled = tail
    .split("")
    .map((ch, i) => (ch === " " ? " " : randomGlyph(tick + i + visibleCount)))
    .join("");
  return plain + scrambled;
}

export function VitrineIntroHandshake() {
  const { phase } = useVitrineIntro();
  const reduce = useReducedMotion();
  const [visibleChars, setVisibleChars] = useState(0);
  const [glyphTick, setGlyphTick] = useState(0);
  const line = facadeIntro.handshakeLine;
  const active = phase === "handshake" || phase === "reveal";
  const typedVisible = active && !reduce ? visibleChars : line.length;
  const typing = active && !reduce && typedVisible < line.length;

  useEffect(() => {
    if (!active || reduce) return;
    queueMicrotask(() => setVisibleChars(0));
    const timers: number[] = [];
    for (let i = 1; i <= line.length; i += 1) {
      timers.push(window.setTimeout(() => setVisibleChars(i), i * CHAR_MS));
    }
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [active, reduce, line.length]);

  useEffect(() => {
    if (!typing) return;
    const id = window.setInterval(() => setGlyphTick((t) => t + 1), 48);
    return () => window.clearInterval(id);
  }, [typing]);

  const displayText = useMemo(() => {
    if (!active || reduce) return line;
    if (typedVisible >= line.length) return line;
    return decryptTail(line, typedVisible, glyphTick);
  }, [active, reduce, line, typedVisible, glyphTick]);

  if (!active) return null;

  const showBlockCursor = active && !reduce && typedVisible < line.length;

  return (
    <div className="scorp-intro-overlay pointer-events-none" aria-hidden>
      <p className="scorp-intro-handshake">
        {displayText}
        {showBlockCursor ? (
          <span className="scorp-intro-handshake-cursor" aria-hidden>
            ▊
          </span>
        ) : null}
      </p>
    </div>
  );
}