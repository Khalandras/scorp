"use client";

import type { CSSProperties, RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { LedgerSealParchmentFilter } from "@/components/ledger/LedgerSealParchmentFilter";
import { facadeLedgerGate } from "@/content/facade";
import { startRadialParchmentBurn } from "@/lib/ledger-seal/ledger-seal-burn";
import { createLedgerSealParticleSystem } from "@/lib/ledger-seal/ledger-seal-particles";
import { playLedgerSealSound } from "@/lib/ledger-seal/ledger-seal-sound";
import {
  clearLedgerSealTransition,
  LEDGER_SEAL_MANIFEST_MS,
  markLedgerUnsealed,
  sealPhaseAfterBridge,
} from "@/lib/ledger-seal-manifest";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const SEAL_SRC = "/brand/ledger-seal-gold-a.png";
type HudPhase = "assemble" | "scan" | "breach";

export function LedgerSealTransition({
  panelAnchorRef,
  onComplete,
}: {
  panelAnchorRef?: RefObject<HTMLElement | null>;
  onComplete?: () => void;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [portalReady, setPortalReady] = useState(false);
  const [bridge, setBridge] = useState(!reduce);
  const [exiting, setExiting] = useState(false);
  const [active, setActive] = useState(false);
  const [open, setOpen] = useState(false);
  const [burning, setBurning] = useState(false);
  const [burnGlowOn, setBurnGlowOn] = useState(false);
  const [hudPhase, setHudPhase] = useState<HudPhase>("assemble");
  const [syncPct, setSyncPct] = useState(0);
  const [tempK, setTempK] = useState(310);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<ReturnType<typeof createLedgerSealParticleSystem> | null>(null);
  const timersRef = useRef<number[]>([]);
  const intervalsRef = useRef<number[]>([]);
  const burnCancelRef = useRef<(() => void) | null>(null);
  const exitingRef = useRef(false);
  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    intervalsRef.current.forEach((i) => window.clearInterval(i));
    intervalsRef.current = [];
    burnCancelRef.current?.();
    burnCancelRef.current = null;
    particlesRef.current?.dispose();
    particlesRef.current = null;
  }, []);

  const finish = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    clearScheduled();
    setExiting(true);
    markLedgerUnsealed();
    clearLedgerSealTransition();
    const delay = reduce ? LEDGER_SEAL_MANIFEST_MS.reduceTotal : LEDGER_SEAL_MANIFEST_MS.skipFade;
    const go = () => {
      if (onComplete) {
        onComplete();
        return;
      }
      router.replace("/ledger");
    };
    const t = window.setTimeout(go, delay);
    timersRef.current.push(t);
  }, [clearScheduled, onComplete, reduce, router]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const t = window.setTimeout(fn, ms);
    timersRef.current.push(t);
  }, []);

  useEffect(() => {
    setPortalReady(true);
    const el = panelAnchorRef?.current;
    if (el) {
      const r = el.getBoundingClientRect();
      setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    }
  }, [panelAnchorRef]);

  useEffect(() => {
    router.prefetch("/ledger");
  }, [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  useEffect(() => {
    let cancelled = false;
    let resizeCleanup: (() => void) | null = null;

    const runAfterBridge = () => {
      if (cancelled) return;
      setBridge(false);
      setActive(true);
      try {
        playLedgerSealSound();
      } catch {
        /* ignore */
      }

      const canvas = canvasRef.current;
      const system = canvas ? createLedgerSealParticleSystem(canvas) : null;
      particlesRef.current = system;
      system?.start();
      const onResize = () => system?.resize();
      window.addEventListener("resize", onResize);
      resizeCleanup = () => window.removeEventListener("resize", onResize);

      let sync = 0;
      const syncTimer = window.setInterval(() => {
        if (cancelled) return;
        sync = Math.min(sync + LEDGER_SEAL_MANIFEST_MS.syncStep, 100);
        setSyncPct(sync);
        if (sync >= 100) window.clearInterval(syncTimer);
      }, LEDGER_SEAL_MANIFEST_MS.syncTickMs);
      intervalsRef.current.push(syncTimer);

      schedule(() => {
        if (!cancelled) setHudPhase("scan");
      }, sealPhaseAfterBridge(LEDGER_SEAL_MANIFEST_MS.scanPhaseAt));

      schedule(() => {
        if (cancelled) return;
        setHudPhase("breach");
        setBurning(true);
        setBurnGlowOn(true);
        const radialBurnMap = document.getElementById("ledger-radial-burn-map") as SVGFEImageElement | null;
        burnCancelRef.current = startRadialParchmentBurn({
          radialBurnMapEl: radialBurnMap,
          durationMs: LEDGER_SEAL_MANIFEST_MS.burnDurationMs,
          onProgress: (progress) => {
            setTempK(Math.round(310 + progress * 1450));
            particlesRef.current?.spawnRingParticles(progress * 150);
          },
        });
      }, sealPhaseAfterBridge(LEDGER_SEAL_MANIFEST_MS.burnStartAt));

      schedule(() => {
        if (cancelled) return;
        setOpen(true);
        particlesRef.current?.stop();
      }, sealPhaseAfterBridge(LEDGER_SEAL_MANIFEST_MS.shutterOpenAt));

      schedule(() => {
        if (!cancelled) finish();
      }, sealPhaseAfterBridge(LEDGER_SEAL_MANIFEST_MS.handoffAt));
    };

    if (reduce) {
      schedule(() => {
        if (!cancelled) finish();
      }, LEDGER_SEAL_MANIFEST_MS.reduceTotal);
    } else {
      schedule(runAfterBridge, LEDGER_SEAL_MANIFEST_MS.bridgeMs);
    }

    return () => {
      cancelled = true;
      resizeCleanup?.();
      clearScheduled();
    };
  }, [reduce, schedule, finish, clearScheduled]);

  const shellClass = [
    "ledger-seal-manifest",
    "ledger-seal-manifest--from-gate",
    bridge && !reduce ? "ledger-seal-manifest--bridge" : "",
    active && !reduce ? "ledger-seal-manifest--active" : "",
    open && !reduce ? "ledger-seal-manifest--open" : "",
    exiting ? "ledger-seal-manifest--exit" : "",
    reduce ? "ledger-seal-manifest--reduce" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const hudText =
    hudPhase === "assemble"
      ? facadeLedgerGate.sealHudAssemble
      : hudPhase === "scan"
        ? facadeLedgerGate.sealHudScan
        : facadeLedgerGate.sealHudBreach;

  const hudClass =
    hudPhase === "scan"
      ? "ledger-seal__hud-text ledger-seal__hud-text--scan"
      : hudPhase === "breach"
        ? "ledger-seal__hud-text ledger-seal__hud-text--breach"
        : "ledger-seal__hud-text";

  const telemetryRight = facadeLedgerGate.sealTelemetryRight
    .replace("{temp}", String(tempK))
    .replace("{sync}", String(syncPct));

  const originStyle =
    origin && bridge
      ? ({ "--seal-bridge-x": `${origin.x}px`, "--seal-bridge-y": `${origin.y}px` } as CSSProperties)
      : undefined;

  const content = (
    <>
      <LedgerSealParchmentFilter />
      <div
        className={shellClass}
        style={originStyle}
        role="status"
        aria-live="polite"
        onClick={() => finish()}
      >
        {open && !reduce ? <div className="ledger-seal__handoff-vignette" aria-hidden /> : null}
        {!reduce ? (
          <>
            <div className="ledger-seal__shutter ledger-seal__shutter--top" aria-hidden />
            <div className="ledger-seal__shutter ledger-seal__shutter--bottom" aria-hidden />
            <svg className="ledger-seal__chevron-seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <polyline
                points="0,46 32,46 50,54 68,46 100,46"
                fill="none"
                stroke="currentColor"
                strokeWidth={0.25}
                opacity={0.55}
              />
            </svg>
            {bridge ? (
              <div className="ledger-seal__panel-bridge" aria-hidden>
                <div className="ledger-order-panel ledger-unlock-tilt ledger-seal__panel-bridge-inner">
                  <p className="ledger-gate-banner">{facadeLedgerGate.banner}</p>
                  <p className="font-display mt-4 text-lg text-[var(--ledger-accent)]">{facadeLedgerGate.sealBridgeLine}</p>
                </div>
              </div>
            ) : null}
            <div className="ledger-seal__telemetry ledger-seal__telemetry--left" aria-hidden>
              {facadeLedgerGate.sealTelemetryLeft}
            </div>
            <div className="ledger-seal__telemetry ledger-seal__telemetry--right" aria-hidden>
              {telemetryRight}
            </div>
            <canvas ref={canvasRef} className="ledger-seal__ember-canvas" aria-hidden />
            <div className="ledger-seal__stage">
              <svg className="ledger-seal__hud-ring ledger-seal__hud-ring--outer" viewBox="0 0 400 400" aria-hidden>
                <circle cx={200} cy={200} r={192} fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="4 10" opacity={0.5} />
                <circle cx={200} cy={200} r={184} fill="none" stroke="currentColor" strokeWidth={2.5} strokeDasharray="70 45 15 45" opacity={0.7} />
                <line x1={200} y1={2} x2={200} y2={16} stroke="currentColor" strokeWidth={2} className="ledger-seal__hud-tick" />
                <line x1={200} y1={384} x2={200} y2={398} stroke="currentColor" strokeWidth={2} className="ledger-seal__hud-tick" />
                <line x1={2} y1={200} x2={16} y2={200} stroke="currentColor" strokeWidth={2} className="ledger-seal__hud-tick" />
                <line x1={384} y1={200} x2={398} y2={200} stroke="currentColor" strokeWidth={2} className="ledger-seal__hud-tick" />
              </svg>
              <svg className="ledger-seal__hud-ring ledger-seal__hud-ring--inner" viewBox="0 0 400 400" aria-hidden>
                <circle cx={200} cy={200} r={168} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="30 20 5 20" opacity={0.65} />
                <circle cx={200} cy={200} r={160} fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="90 120" opacity={0.4} />
              </svg>
              <div className="ledger-seal__wrapper">
                <div className={`ledger-seal__assembly${burning ? " ledger-seal__assembly--burning" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={SEAL_SRC} alt="" className="ledger-seal__piece ledger-seal__piece--outer" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={SEAL_SRC} alt="" className="ledger-seal__piece ledger-seal__piece--mid" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={SEAL_SRC} alt="" className="ledger-seal__piece ledger-seal__piece--core" />
                </div>
                <div className="ledger-seal__scan-laser" aria-hidden />
                <div className="ledger-seal__engraving-pulse" aria-hidden />
                <div
                  className={`ledger-seal__burn-glow${burnGlowOn ? " ledger-seal__burn-glow--ignited" : ""}`}
                  aria-hidden
                />
              </div>
              <p className={hudClass}>{hudText}</p>
            </div>
          </>
        ) : (
          <div className="ledger-seal__stage ledger-seal__stage--reduce">
            <div className="ledger-seal__wrapper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SEAL_SRC} alt="" className="ledger-seal__piece-reduce" width={1587} height={2245} />
            </div>
          </div>
        )}
        <div className="ledger-seal__foot">
          <p className="ledger-seal__caption">
            {reduce ? facadeLedgerGate.reducedMotionLine : facadeLedgerGate.sealCaption}
          </p>
          <p className="ledger-seal__skip">{facadeLedgerGate.sealSkipHint}</p>
        </div>
      </div>
    </>
  );

  if (!portalReady) {
    return null;
  }

  return createPortal(content, document.body);
}