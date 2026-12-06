"use client";

import { useEffect, useState } from "react";
import {
  LEDGER_UNSEAL_HANDOFF_MS,
  LEDGER_UNSEAL_REVEAL_KEY,
} from "@/lib/ledger-seal-manifest";
import { LedgerUnsealSeal } from "@/components/ledger/LedgerUnsealSeal";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const MAX_MS = LEDGER_UNSEAL_HANDOFF_MS.overlayFadeMs + 200;

function readUnsealRevealFlag(): boolean {
  try {
    return sessionStorage.getItem(LEDGER_UNSEAL_REVEAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function LedgerUnsealOverlay({ enabled }: { enabled: boolean }) {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled || reduce) return;
    if (!readUnsealRevealFlag()) return;
    setVisible(true);
    const hide = () => setVisible(false);
    const max = window.setTimeout(hide, MAX_MS);

    const observer = new MutationObserver(() => {
      if (document.querySelector(".ledger-constellation-shell")) {
        window.setTimeout(hide, 120);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(max);
      observer.disconnect();
    };
  }, [enabled, reduce]);

  if (!visible) return null;

  return (
    <>
      <div className="ledger-unseal-overlay" aria-hidden />
      <LedgerUnsealSeal />
    </>
  );
}