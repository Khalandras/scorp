"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { LEDGER_UNSEAL_HANDOFF_MS } from "@/lib/ledger-seal-manifest";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const SEAL_SRC = "/brand/ledger-seal-gold-a.png";
const DURATION_MS = LEDGER_UNSEAL_HANDOFF_MS.overlayFadeMs;
/** Mesure pixel PNG 1587×2245 (centre masse or). */
export const SEAL_OBJECT_POSITION_X = 51.8;
export const SEAL_OBJECT_POSITION_Y = 49.8;
export const SEAL_OBJECT_POSITION = `${SEAL_OBJECT_POSITION_X}% ${SEAL_OBJECT_POSITION_Y}%`;
/** Cadrage légende dans le cercle HUD (affiner 1.08–1.14). */
export const MEDALLION_IMG_SCALE = 1.12;
const MEDALLION_FILTER = "contrast(1.14) brightness(0.94) saturate(1.04)";
const SHINE_MAX_OPACITY = 0.26;

const ACT1_END = 550;
const ACT2_END = 1350;

type Ember = { x: number; y: number; vy: number; life: number; size: number; warm: boolean };

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function easeOut(t: number): number {
  return 1 - (1 - t) ** 3;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

const EDGE_MASK = "radial-gradient(circle at 50% 50%, #000 65%, transparent 71%)";

function burnMaskImage(burnRadius: number): string {
  const r = burnRadius;
  return `radial-gradient(circle at 50% 50%, transparent ${Math.max(0, r - 4)}%, #000 ${r + 2}%, #000 65%, transparent 71%)`;
}

function spawnEmberOnRim(
  embers: Ember[],
  cx: number,
  cy: number,
  radius: number,
  intensity: number,
) {
  const count = Math.floor(1 + intensity * 2);
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    embers.push({
      x: cx + Math.cos(angle) * radius * (0.92 + Math.random() * 0.08),
      y: cy + Math.sin(angle) * radius * (0.92 + Math.random() * 0.08),
      vy: (0.35 + Math.random() * 0.65) * (1 + intensity * 0.85),
      life: 0.5 + Math.random() * 0.5,
      size: 1 + Math.random() * 2,
      warm: Math.random() > 0.45,
    });
  }
  if (embers.length > 64) {
    embers.splice(0, embers.length - 64);
  }
}

export function LedgerUnsealSeal({
  unsealStartedAt,
  portal = false,
}: {
  unsealStartedAt: number | null;
  portal?: boolean;
}) {
  const reduce = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const embersRef = useRef<Ember[]>([]);
  const rafRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const medallionRef = useRef<HTMLDivElement>(null);
  const shineRef = useRef<HTMLDivElement>(null);
  const hudOuterRef = useRef<SVGCircleElement>(null);
  const hudInnerRef = useRef<SVGCircleElement>(null);
  const shockwaveRef = useRef<HTMLDivElement>(null);
  const burnRingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (unsealStartedAt !== null) {
      startRef.current = unsealStartedAt;
    } else if (startRef.current === null) {
      startRef.current = performance.now();
    }
  }, [unsealStartedAt]);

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

    const start = startRef.current ?? performance.now();

    const applyFinal = () => {
      const med = medallionRef.current;
      const burnRing = burnRingRef.current;
      const shock = shockwaveRef.current;
      const shine = shineRef.current;
      if (med) {
        med.style.opacity = "0";
        med.style.transform = "scale(1)";
        med.style.filter = "none";
        med.style.maskImage = burnMaskImage(75);
        med.style.webkitMaskImage = burnMaskImage(75);
      }
      if (burnRing) {
        burnRing.style.opacity = "0";
      }
      if (shock) {
        shock.style.opacity = "0";
      }
      if (shine) {
        shine.style.opacity = "0";
      }
    };

    const tick = (now: number) => {
      const elapsed = now - start;

      if (elapsed >= DURATION_MS) {
        applyFinal();
        return;
      }

      const med = medallionRef.current;
      const shine = shineRef.current;
      const hudOut = hudOuterRef.current;
      const hudIn = hudInnerRef.current;
      const shock = shockwaveRef.current;
      const burnRing = burnRingRef.current;

      if (elapsed < ACT1_END) {
        const t1 = easeOut(clamp01(elapsed / ACT1_END));
        if (med) {
          med.style.opacity = String(t1);
          med.style.transform = `scale(${1.08 - 0.08 * t1})`;
          med.style.filter = MEDALLION_FILTER;
          med.style.maskImage = EDGE_MASK;
          med.style.webkitMaskImage = EDGE_MASK;
        }
        if (hudOut) {
          hudOut.style.transform = `rotate(${18 * (1 - t1)}deg)`;
        }
        if (hudIn) {
          hudIn.style.transform = `rotate(${-24 * (1 - t1)}deg)`;
        }
        if (shine) {
          const sweep = -120 + 240 * t1;
          shine.style.opacity = String(t1 * SHINE_MAX_OPACITY);
          shine.style.transform = `translateX(${sweep}%)`;
        }
        if (shock) {
          shock.style.opacity = "0";
          shock.style.transform = "scale(1)";
        }
        if (burnRing) {
          burnRing.style.opacity = "0";
        }
      } else if (elapsed < ACT2_END) {
        const p2 = easeOut(clamp01((elapsed - ACT1_END) / (ACT2_END - ACT1_END)));
        const glowA = 0.15 + 0.2 * p2;
        const glowB = 0.12 + 0.16 * p2;
        if (med) {
          med.style.opacity = "1";
          med.style.transform = "scale(1)";
          med.style.filter = [
            MEDALLION_FILTER,
            `drop-shadow(0 0 ${8 + 6 * p2}px rgba(255, 174, 0, ${glowA}))`,
            `drop-shadow(0 0 ${14 + 8 * p2}px rgba(196, 92, 38, ${glowB}))`,
          ].join(" ");
        }
        if (hudOut) hudOut.style.transform = "rotate(0deg)";
        if (hudIn) hudIn.style.transform = "rotate(0deg)";
        if (shine) shine.style.opacity = String(SHINE_MAX_OPACITY * 0.4 * (1 - p2));
        if (shock) {
          shock.style.opacity = String(0.85 * (1 - p2));
          shock.style.transform = `scale(${1 + 1.1 * p2})`;
        }
        if (burnRing) burnRing.style.opacity = "0";
        if (med) {
          med.style.maskImage = EDGE_MASK;
          med.style.webkitMaskImage = EDGE_MASK;
        }

        const medRect = med?.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        if (medRect && Math.random() < 0.22 + p2 * 0.38) {
          const cx = medRect.left + medRect.width / 2 - canvasRect.left;
          const cy = medRect.top + medRect.height / 2 - canvasRect.top;
          const radius = medRect.width / 2;
          spawnEmberOnRim(embersRef.current, cx, cy, radius, p2);
        }
      } else {
        const p3 = easeInOut(clamp01((elapsed - ACT2_END) / (DURATION_MS - ACT2_END)));
        const burnRadius = 75 * p3;
        if (med) {
          med.style.opacity = String(1 - p3 * 0.15);
          med.style.transform = "scale(1)";
          med.style.filter =
            p3 < 0.35
              ? `${MEDALLION_FILTER} drop-shadow(0 0 ${10 - 4 * p3}px rgba(255, 174, 0, ${0.28 * (1 - p3)}))`
              : MEDALLION_FILTER;
          const mask = burnMaskImage(burnRadius);
          med.style.maskImage = mask;
          med.style.webkitMaskImage = mask;
        }
        if (shine) shine.style.opacity = "0";
        if (shock) shock.style.opacity = "0";
        if (burnRing) {
          burnRing.style.opacity = String(0.55 * (1 - p3 * 0.85));
          burnRing.style.width = "100%";
          burnRing.style.height = "100%";
        }

        const medRect = med?.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        if (medRect && Math.random() < 0.28) {
          const cx = medRect.left + medRect.width / 2 - canvasRect.left;
          const cy = medRect.top + medRect.height / 2 - canvasRect.top;
          spawnEmberOnRim(embersRef.current, cx, cy, medRect.width / 2, 0.6 + p3);
        }
      }

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      embersRef.current = embersRef.current.filter((p) => {
        p.y -= p.vy;
        p.life -= 0.012;
        const alpha = Math.max(0, p.life);
        if (p.warm) {
          ctx.fillStyle = `rgba(255, 174, 0, ${alpha * 0.7})`;
        } else {
          ctx.fillStyle = `rgba(196, 92, 38, ${alpha * 0.65})`;
        }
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
      embersRef.current = [];
    };
  }, [reduce, unsealStartedAt]);

  if (reduce) return null;

  const rootClass = ["ledger-unseal-seal", portal ? "ledger-unseal-seal--portal" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass} aria-hidden>
      <canvas ref={canvasRef} className="ledger-unseal-seal__embers" />
      <div className="ledger-unseal-seal__stage">
        <svg
          className="ledger-unseal-hud-rings"
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden
        >
          <g className="ledger-unseal-hud-rings__outer">
            <circle
              ref={hudOuterRef}
              cx="100"
              cy="100"
              r="96"
              stroke="var(--ledger-accent)"
              strokeWidth="1"
              strokeDasharray="4 10"
              opacity="0.55"
            />
          </g>
          <g className="ledger-unseal-hud-rings__inner">
            <circle
              ref={hudInnerRef}
              cx="100"
              cy="100"
              r="88"
              stroke="var(--ledger-accent)"
              strokeWidth="1"
              strokeDasharray="30 20 5 20"
              opacity="0.45"
            />
          </g>
        </svg>
        <div className="ledger-unseal-medallion-stack">
          <div ref={shockwaveRef} className="ledger-unseal-shockwave" aria-hidden />
          <div ref={burnRingRef} className="ledger-unseal-burn-ring" aria-hidden />
          <div
            ref={medallionRef}
            className="ledger-unseal-medallion"
            style={
              {
                "--seal-img-scale": MEDALLION_IMG_SCALE,
                "--seal-object-position": SEAL_OBJECT_POSITION,
              } as CSSProperties
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SEAL_SRC} alt="" draggable={false} width={1587} height={2245} />
            <div ref={shineRef} className="ledger-unseal-shine" aria-hidden />
          </div>
        </div>
      </div>
    </div>
  );
}