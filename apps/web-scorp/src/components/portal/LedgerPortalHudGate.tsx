"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export const LEDGER_HUD_CLICK_WINDOW_MS = 2500;
export const LEDGER_HUD_CLICKS_REQUIRED = 5;

export function ledgerHudClickThreshold(
  prevCount: number,
  prevAtMs: number,
  nowMs: number,
  windowMs: number = LEDGER_HUD_CLICK_WINDOW_MS,
): { count: number; atMs: number } {
  if (nowMs - prevAtMs > windowMs) {
    return { count: 1, atMs: nowMs };
  }
  return { count: prevCount + 1, atMs: prevAtMs };
}

export function LedgerPortalHudGate({
  enabled,
  children,
  className = "",
}: {
  enabled: boolean;
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const clicksRef = useRef({ count: 0, atMs: 0 });
  const [flash, setFlash] = useState(false);

  const onChannelClick = useCallback(() => {
    if (!enabled) return;
    const now = Date.now();
    const next = ledgerHudClickThreshold(clicksRef.current.count, clicksRef.current.atMs, now);
    clicksRef.current = next;
    if (next.count < LEDGER_HUD_CLICKS_REQUIRED) return;
    clicksRef.current = { count: 0, atMs: 0 };
    if (!reduceMotion) {
      setFlash(true);
      window.setTimeout(() => setFlash(false), 320);
    }
    router.push("/ledger");
  }, [enabled, reduceMotion, router]);

  if (!enabled) {
    return <span className={className}>{children}</span>;
  }

  return (
    <span
      role="presentation"
      className={`cursor-default select-none ${flash ? "portal-hud-registre-flash" : ""} ${className}`.trim()}
      onClick={onChannelClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onChannelClick();
        }
      }}
      tabIndex={-1}
      aria-hidden
    >
      {children}
    </span>
  );
}