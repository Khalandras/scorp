"use client";

import { useEffect, useRef, useState } from "react";
import {
  SCORP_SEAL_AXIS_H,
  SCORP_SEAL_AXIS_V,
  SCORP_SEAL_DIAMOND_PATH,
  SCORP_SEAL_RING,
  SCORP_SEAL_VIEWBOX,
} from "@/lib/scorp-seal-mark";
import { LEDGER_UNSEAL_HANDOFF_MS } from "@/lib/ledger-seal-manifest";
import { useReducedMotion } from "@/lib/use-reduced-motion";

type SealPhase = "assemble" | "ember" | "burn";

type Ember = { x: number; y: number; vy: number; life: number; size: number };

const DURATION_MS = LEDGER_UNSEAL_HANDOFF_MS.overlayFadeMs;
const FILTER_ID = "ledger-unseal-seal-heat";

function phaseFromElapsed(elapsed: number): SealPhase {
  if (elapsed < 600) return "assemble";
  if (elapsed < 1400) return "ember";
  return "burn";
}

export function LedgerUnsealSeal({
  unsealStartedAt,
  portal = false,
}: {
  unsealStartedAt: number | null;
  portal?: boolean;
}) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<SealPhase>("assemble");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const embersRef = useRef<Ember[]>([]);
  const rafRef = useRef(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (unsealStartedAt !== null) {
      startRef.current = unsealStartedAt;
    } else if (startRef.current === null) {
      startRef.current = performance.now();
    }
  }, [unsealStartedAt]);

  useEffect(() => {
    if (reduce) return;
    const start = startRef.current ?? performance.now();
    const sync = () => {
      const elapsed = performance.now() - start;
      if (elapsed >= DURATION_MS) return;
      setPhase(phaseFromElapsed(elapsed));
      rafRef.current = requestAnimationFrame(sync);
    };
    rafRef.current = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(rafRef.current);
  }, [reduce, unsealStartedAt]);

  useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const spawn = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      for (let i = 0; i < 3; i += 1) {
        embersRef.current.push({
          x: w * 0.5 + (Math.random() - 0.5) * w * 0.35,
          y: h * 0.55 + Math.random() * h * 0.15,
          vy: 0.35 + Math.random() * 0.65,
          life: 0.5 + Math.random() * 0.5,
          size: 1 + Math.random() * 2,
        });
      }
      if (embersRef.current.length > 48) {
        embersRef.current.splice(0, embersRef.current.length - 48);
      }
    };

    const animStart = startRef.current ?? performance.now();
    const tick = (now: number) => {
      const elapsed = now - animStart;
      if (elapsed > DURATION_MS) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      if (elapsed > 500 && Math.random() < 0.35) spawn();

      embersRef.current = embersRef.current.filter((p) => {
        p.y -= p.vy;
        p.life -= 0.012;
        const alpha = Math.max(0, p.life);
        ctx.fillStyle = `rgba(196, 92, 38, ${alpha * 0.65})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        return p.life > 0 && p.y > -4;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(rafRef.current);
    };
  }, [reduce, unsealStartedAt]);

  if (reduce) return null;

  const rootClass = [
    "ledger-unseal-seal",
    `ledger-unseal-seal--phase-${phase}`,
    portal ? "ledger-unseal-seal--portal" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass} aria-hidden>
      <div className="ledger-unseal-seal__stage">
        <canvas ref={canvasRef} className="ledger-unseal-seal__embers" />
        <svg
          className="ledger-unseal-seal__mark"
          viewBox={SCORP_SEAL_VIEWBOX}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <filter id={FILTER_ID} x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4">
                <animate attributeName="baseFrequency" dur="2.2s" values="0.01;0.03;0.015" />
              </feTurbulence>
              <feDisplacementMap in="SourceGraphic" scale="3" />
            </filter>
          </defs>
          <g filter={`url(#${FILTER_ID})`} className="ledger-unseal-seal__rings">
            <circle
              cx={SCORP_SEAL_RING.cx}
              cy={SCORP_SEAL_RING.cy}
              r={SCORP_SEAL_RING.r}
              stroke="currentColor"
              strokeWidth={SCORP_SEAL_RING.strokeWidth}
            />
            <path d={SCORP_SEAL_DIAMOND_PATH} stroke="currentColor" strokeWidth="0.55" />
            <line
              x1={SCORP_SEAL_AXIS_V.x1}
              y1={SCORP_SEAL_AXIS_V.y1}
              x2={SCORP_SEAL_AXIS_V.x2}
              y2={SCORP_SEAL_AXIS_V.y2}
              stroke="currentColor"
              strokeWidth={SCORP_SEAL_AXIS_V.strokeWidth}
              opacity="0.55"
            />
            <line
              x1={SCORP_SEAL_AXIS_H.x1}
              y1={SCORP_SEAL_AXIS_H.y1}
              x2={SCORP_SEAL_AXIS_H.x2}
              y2={SCORP_SEAL_AXIS_H.y2}
              stroke="currentColor"
              strokeWidth={SCORP_SEAL_AXIS_H.strokeWidth}
            />
          </g>
        </svg>
      </div>
    </div>
  );
}