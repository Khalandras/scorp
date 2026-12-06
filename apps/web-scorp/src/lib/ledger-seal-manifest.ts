export const LEDGER_UNSEALED_SESSION_KEY = "ledger-unsealed";

/** Coffre validé, transition en cours (évite redirect serveur/client prématuré). */
export const LEDGER_SEAL_TRANSITION_KEY = "ledger-seal-transition";

export function markLedgerSealTransition(): void {
  try {
    sessionStorage.setItem(LEDGER_SEAL_TRANSITION_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function clearLedgerSealTransition(): void {
  try {
    sessionStorage.removeItem(LEDGER_SEAL_TRANSITION_KEY);
  } catch {
    /* ignore */
  }
}

export function isLedgerSealTransitionActive(): boolean {
  try {
    return sessionStorage.getItem(LEDGER_SEAL_TRANSITION_KEY) === "1";
  } catch {
    return false;
  }
}

export const LEDGER_SEAL_MANIFEST_MS = {
  bridgeMs: 500,
  scanPhaseAt: 850,
  burnStartAt: 1400,
  shutterOpenAt: 2850,
  shutterDurationMs: 950,
  handoffAt: 3800,
  burnDurationMs: 1400,
  syncTickMs: 55,
  syncStep: 7,
  skipFade: 400,
  reduceTotal: 350,
  ringSpinMs: 3100,
} as const;

export function sealPhaseAfterBridge(phaseMs: number): number {
  return phaseMs + LEDGER_SEAL_MANIFEST_MS.bridgeMs;
}

/** Handoff manifest → page /ledger (shell scan, overlay, constellation). */
export const LEDGER_UNSEAL_HANDOFF_MS = {
  shellUnsealMs: 2500,
  overlayFadeMs: 2200,
  constellationRevealMs: 1100,
} as const;

export const LEDGER_UNSEAL_REVEAL_KEY = "ledger-unseal-reveal";

/** Transition inline unlock → ledger sans second overlay plein écran. */
export const LEDGER_INLINE_UNSEAL_KEY = "ledger-inline-unseal";

export function isLedgerInlineUnsealActive(): boolean {
  try {
    return sessionStorage.getItem(LEDGER_INLINE_UNSEAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearLedgerInlineUnseal(): void {
  try {
    sessionStorage.removeItem(LEDGER_INLINE_UNSEAL_KEY);
  } catch {
    /* ignore */
  }
}

export function markLedgerUnsealed(): void {
  try {
    sessionStorage.setItem(LEDGER_UNSEALED_SESSION_KEY, "1");
    if (!isLedgerInlineUnsealActive()) {
      sessionStorage.setItem(LEDGER_UNSEAL_REVEAL_KEY, "1");
    }
  } catch {
    /* ignore */
  }
}