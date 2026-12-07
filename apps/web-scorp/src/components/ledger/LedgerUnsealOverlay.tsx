"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLedgerTransitionOptional } from "@/components/ledger/LedgerTransitionContext";
import { LedgerUnsealSeal } from "@/components/ledger/LedgerUnsealSeal";
import {
  LEDGER_UNSEAL_HANDOFF_MS,
  LEDGER_UNSEAL_REVEAL_KEY,
  clearLedgerInlineUnseal,
  isLedgerInlineUnsealActive,
} from "@/lib/ledger-seal-manifest";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const MAX_MS = LEDGER_UNSEAL_HANDOFF_MS.overlayFadeMs + 200;
const INLINE_OVERLAY_FADE_START_MS = 1350;
const INLINE_OVERLAY_FADE_END_MS = LEDGER_UNSEAL_HANDOFF_MS.overlayFadeMs;

function readUnsealRevealFlag(): boolean {
  try {
    return sessionStorage.getItem(LEDGER_UNSEAL_REVEAL_KEY) === "1";
  } catch {
    return false;
  }
}

function clearUnsealRevealFlag(): void {
  try {
    sessionStorage.removeItem(LEDGER_UNSEAL_REVEAL_KEY);
  } catch {
    /* ignore */
  }
}

export function LedgerUnsealOverlay() {
  const reduce = useReducedMotion();
  const pathname = usePathname() ?? "";
  const transition = useLedgerTransitionOptional();
  const phase = transition?.phase ?? "idle";
  const [legacyVisible, setLegacyVisible] = useState(false);
  const inlineOverlayRef = useRef<HTMLDivElement>(null);

  const inlineActive = phase !== "idle";
  const unsealStartedAt = transition?.unsealStartedAt ?? null;
  const onLedgerHome = pathname === "/ledger";

  useEffect(() => {
    if (reduce || inlineActive) return;
    if (!onLedgerHome || !readUnsealRevealFlag()) return;
    if (isLedgerInlineUnsealActive()) return;

    clearUnsealRevealFlag();

    const showId = requestAnimationFrame(() => setLegacyVisible(true));
    const hide = () => setLegacyVisible(false);
    const max = window.setTimeout(hide, MAX_MS);

    const observer = new MutationObserver(() => {
      if (document.querySelector(".ledger-constellation-shell")) {
        window.setTimeout(hide, 120);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(showId);
      window.clearTimeout(max);
      observer.disconnect();
    };
  }, [reduce, inlineActive, onLedgerHome]);

  useEffect(() => {
    if (phase === "idle" && isLedgerInlineUnsealActive()) {
      clearLedgerInlineUnseal();
    }
  }, [phase]);

  useEffect(() => {
    if (reduce || !inlineActive || unsealStartedAt === null) return;

    const el = inlineOverlayRef.current;
    if (!el) return;

    let raf = 0;
    const fadeSpan = INLINE_OVERLAY_FADE_END_MS - INLINE_OVERLAY_FADE_START_MS;

    const tick = () => {
      const elapsed = performance.now() - unsealStartedAt;
      if (elapsed < INLINE_OVERLAY_FADE_START_MS) {
        el.style.opacity = "1";
      } else if (elapsed >= INLINE_OVERLAY_FADE_END_MS) {
        el.style.opacity = "0";
        return;
      } else {
        const p = (elapsed - INLINE_OVERLAY_FADE_START_MS) / fadeSpan;
        el.style.opacity = String(1 - p);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.style.opacity = "";
    };
  }, [reduce, inlineActive, unsealStartedAt]);

  if (reduce) return null;

  const visible = inlineActive || legacyVisible;
  if (!visible) return null;

  const overlayClass = inlineActive
    ? "ledger-unseal-overlay ledger-unseal-overlay--inline"
    : "ledger-unseal-overlay";

  return (
    <>
      <div
        ref={inlineActive ? inlineOverlayRef : undefined}
        className={overlayClass}
        aria-hidden
      />
      <LedgerUnsealSeal unsealStartedAt={unsealStartedAt} portal={inlineActive} />
    </>
  );
}