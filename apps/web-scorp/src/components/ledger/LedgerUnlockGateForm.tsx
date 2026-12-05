"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { unlockLedgerGate, type LedgerUnlockFormState } from "@/app/actions";
import { LedgerGateBreachLayers } from "@/components/ledger/LedgerGateBreachLayers";
import {
  LEDGER_GATE_ATTEMPTS_KEY,
  useLedgerGateEffects,
} from "@/components/ledger/LedgerGateEffectsContext";
import { facadeLedgerGate } from "@/content/facade";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const ERR_TEXT: Record<string, string> = {
  key: "Phrase incorrecte.",
  config: "Coffre non configuré côté serveur.",
};

function UnlockSubmit({ gateConfigured, verifying }: { gateConfigured: boolean; verifying?: boolean }) {
  const { pending } = useFormStatus();
  const label = pending ? facadeLedgerGate.sealVerifying : facadeLedgerGate.submit;
  return (
    <button
      type="submit"
      className={`ledger-btn w-full${pending ? " ledger-unlock-submit--pending" : ""}`}
      disabled={!gateConfigured || pending}
    >
      {verifying ? facadeLedgerGate.sealVerifying : label}
    </button>
  );
}

export function LedgerUnlockGateForm({
  gateConfigured,
  errMessage,
  onUnlockSuccess,
}: {
  gateConfigured: boolean;
  errMessage: string | null;
  onUnlockSuccess?: () => void;
}) {
  const reduce = useReducedMotion();
  const { breachLevel, breachActive, triggerBreach } = useLedgerGateEffects();
  const [state, formAction] = useActionState<LedgerUnlockFormState, FormData>(unlockLedgerGate, null);
  const lastBreachState = useRef<LedgerUnlockFormState | null>(null);
  const okHandledRef = useRef(false);

  useEffect(() => {
    if (!state?.ok || okHandledRef.current) return;
    okHandledRef.current = true;
    onUnlockSuccess?.();
  }, [state?.ok, onUnlockSuccess]);

  useEffect(() => {
    if (state?.error !== "key") return;
    if (state === lastBreachState.current) return;
    lastBreachState.current = state;

    let level = 1;
    try {
      const prev = Number.parseInt(sessionStorage.getItem(LEDGER_GATE_ATTEMPTS_KEY) ?? "0", 10);
      level = Number.isFinite(prev) ? prev + 1 : 1;
      sessionStorage.setItem(LEDGER_GATE_ATTEMPTS_KEY, String(level));
    } catch {
      /* ignore */
    }
    triggerBreach(level);
  }, [state, triggerBreach]);

  const clientErr = state?.error ? ERR_TEXT[state.error] : null;
  const err = clientErr ?? errMessage;
  const showIncident = !reduce && breachActive && breachLevel >= 3 && err;
  const errPulse = err && !reduce ? "ledger-gate-incident--err" : "";
  const denyInput = !reduce && breachActive && breachLevel >= 2 ? "ledger-gate-input--deny" : "";
  const breachPanel =
    breachActive && breachLevel >= 1 && !reduce
      ? `ledger-gate-incident--breach ledger-gate-incident--breach-${Math.min(breachLevel, 3)}`
      : "";
  const verifying = state?.ok === true;

  return (
    <>
      <LedgerGateBreachLayers />
      <div className={`ledger-gate-incident p-6 ${errPulse} ${breachPanel}`}>
        <div className="ledger-gate-banner flex flex-wrap items-baseline justify-between gap-2">
          <span>{facadeLedgerGate.banner}</span>
          <span className="ledger-gate-status ledger-gate-status--locked" role="status">
            {facadeLedgerGate.statusLocked}
          </span>
        </div>
        <h1 className="font-display mt-5 text-lg text-[var(--ledger-accent)]">{facadeLedgerGate.title}</h1>
        <p className="mt-3 text-sm text-[var(--ledger-muted)]">{facadeLedgerGate.lead}</p>
        {showIncident ? (
          <div className="ledger-gate-incident-escalation" role="alert">
            <p className="ledger-gate-incident-escalation__title">{facadeLedgerGate.incidentTitle}</p>
            <p className="ledger-gate-incident-escalation__body">{facadeLedgerGate.incidentBody}</p>
            {err ? <p className="ledger-gate-incident-escalation__sub">{err}</p> : null}
          </div>
        ) : err ? (
          <p
            className="mt-4 text-sm text-[color-mix(in_srgb,#e04040_90%,var(--ledger-accent))]"
            role="alert"
          >
            {err}
          </p>
        ) : null}
        <form action={formAction} className="mt-6 flex flex-col gap-3">
          <label className="text-xs font-mono uppercase tracking-wider text-[var(--ledger-muted)]">
            {facadeLedgerGate.keyLabel}
            <input
              name="key"
              type="password"
              className={`mt-1 w-full border border-[color-mix(in_srgb,#8b2e2e_35%,var(--ledger-border))] bg-[#0a0808] font-mono ${denyInput}`}
              required
              autoComplete="off"
            />
          </label>
          <UnlockSubmit gateConfigured={gateConfigured} verifying={verifying} />
        </form>
        <Link href="/portal" className="ledger-gate-btn-cancel mt-3">
          {facadeLedgerGate.cancel}
        </Link>
      </div>
    </>
  );
}