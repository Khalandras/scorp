"use client";

import { useEffect, useRef, useState } from "react";
import { useVitrineIntro } from "@/components/public/VitrineIntroProvider";
import { facadeHero, facadeTickerLines } from "@/content/facade";
import { MOTION_STAGGER_MS } from "@/lib/motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const TICKER_MS = 5000;
const TIME_GLITCH_MS = 130;

export function HeroReadoutPanel({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const { phase, readoutPhaseActive, introEnabled } = useVitrineIntro();
  const staticLines = facadeHero.readout;
  const totalRevealLines = staticLines.length + 1;

  const [revealedCount, setRevealedCount] = useState(reduce ? totalRevealLines : 0);
  const [scanVisible, setScanVisible] = useState(false);
  const [timeLine, setTimeLine] = useState<string | null>(null);
  const [timeGlitch, setTimeGlitch] = useState(false);
  const [tickerIndex, setTickerIndex] = useState(0);
  const prevMinuteRef = useRef<number | null>(null);
  const readoutBootStarted = useRef(false);

  useEffect(() => {
    if (reduce || (phase === "off" && !introEnabled)) {
      setRevealedCount(totalRevealLines);
    }
  }, [reduce, phase, introEnabled, totalRevealLines]);

  useEffect(() => {
    if (phase === "sync") {
      readoutBootStarted.current = false;
      if (!reduce && introEnabled) {
        setRevealedCount(0);
      }
    }
  }, [phase, reduce, introEnabled]);

  useEffect(() => {
    if (reduce || !readoutPhaseActive || readoutBootStarted.current) return;
    readoutBootStarted.current = true;
    setScanVisible(true);
    const timers: number[] = [];
    for (let i = 0; i < totalRevealLines; i += 1) {
      timers.push(
        window.setTimeout(() => {
          setRevealedCount(i + 1);
        }, (i + 1) * MOTION_STAGGER_MS),
      );
    }
    timers.push(
      window.setTimeout(() => {
        setScanVisible(false);
      }, totalRevealLines * MOTION_STAGGER_MS + 520),
    );
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [readoutPhaseActive, reduce, totalRevealLines]);

  useEffect(() => {
    const format = () => {
      const now = new Date();
      const minute = now.getMinutes();
      const t = now.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      });
      setTimeLine(`HEURE LOCALE · ${t.toUpperCase()}`);
      if (!reduce && prevMinuteRef.current !== null && prevMinuteRef.current !== minute) {
        setTimeGlitch(true);
        window.setTimeout(() => setTimeGlitch(false), TIME_GLITCH_MS);
      }
      prevMinuteRef.current = minute;
    };
    format();
    const id = window.setInterval(format, 60_000);
    return () => window.clearInterval(id);
  }, [reduce]);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => {
      setTickerIndex((i) => (i + 1) % facadeTickerLines.length);
    }, TICKER_MS);
    return () => window.clearInterval(id);
  }, [reduce]);

  const timeReady = timeLine !== null;
  const timeRevealed = revealedCount > staticLines.length;

  return (
    <div
      className={`scorp-panel-readout scorp-panel-readout--compact scorp-readout-bracket scorp-readout-scan-once ${
        scanVisible ? "is-scan-visible" : ""
      } ${className}`}
      aria-hidden
    >
      <ul className="scorp-readout-list">
        {staticLines.map((line, i) => {
          const isStatut = line.startsWith("STATUT");
          const revealed = revealedCount > i;
          return (
            <li
              key={line}
              className={`scorp-readout-line ${revealed ? "is-revealed" : ""} ${
                isStatut && revealed && !reduce ? "scorp-readout-statut-pulse" : ""
              }`}
              style={{
                transitionDelay: reduce ? "0ms" : `${i * MOTION_STAGGER_MS}ms`,
              }}
            >
              {line}
            </li>
          );
        })}
        {timeReady && timeRevealed ? (
          <li
            className={`scorp-readout-line is-revealed ${timeGlitch ? "scorp-readout-time-glitch" : ""}`}
            style={{
              transitionDelay: reduce ? "0ms" : `${staticLines.length * MOTION_STAGGER_MS}ms`,
            }}
          >
            {timeLine}
            {!reduce ? <span className="scorp-readout-cursor">_</span> : null}
          </li>
        ) : timeReady && !timeRevealed ? (
          <li className="scorp-readout-line" aria-hidden>
            &nbsp;
          </li>
        ) : null}
        {!reduce ? (
          <li
            className={`scorp-readout-line scorp-readout-line--ticker ${
              revealedCount >= totalRevealLines ? "is-revealed" : ""
            }`}
          >
            {facadeTickerLines[tickerIndex]}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
