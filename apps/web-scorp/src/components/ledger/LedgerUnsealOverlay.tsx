"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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

  const inlineActive = phase !== "idle";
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

  if (reduce) return null;

  const visible = inlineActive || legacyVisible;
  if (!visible) return null;

  const overlayClass = inlineActive
    ? "ledger-unseal-overlay ledger-unseal-overlay--inline"
    : "ledger-unseal-overlay";

  return (
    <>
      <div className={overlayClass} aria-hidden />
      <LedgerUnsealSeal
        unsealStartedAt={transition?.unsealStartedAt ?? null}
        portal={inlineActive}
      />
    </>
  );
}