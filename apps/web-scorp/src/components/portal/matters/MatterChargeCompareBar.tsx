"use client";

import { PortalAnimatedNumber } from "@/components/motion/PortalMotionPrimitives";
import type { MatterChargeScenarios } from "@/lib/matters/matter-charge-scenarios";

function formatMinutes(m: number): string {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

function Cell({
  label,
  fine,
  minutes,
}: {
  label: string;
  fine: number;
  minutes: number;
}) {
  return (
    <div className="rounded border border-[var(--scorp-border)] p-3">
      <p className="text-xs uppercase tracking-wide text-[var(--scorp-muted)]">{label}</p>
      <p className="mt-1 font-display text-lg text-white">
        <PortalAnimatedNumber value={fine} /> $
      </p>
      <p className="text-xs text-[var(--scorp-muted)]">{formatMinutes(minutes)} retenus</p>
    </div>
  );
}

export function MatterChargeCompareBar({ scenarios }: { scenarios: MatterChargeScenarios | null }) {
  if (!scenarios?.plea && !scenarios?.trial) {
    return (
      <p className="text-xs text-[var(--scorp-muted)]">
        Cochez des chefs retenus et assignez Transaction ou Procès pour afficher le comparatif chiffré.
      </p>
    );
  }
  const delta = scenarios.delta;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {scenarios.plea ? (
        <Cell label="Transaction (plea)" fine={scenarios.plea.retainedFine} minutes={scenarios.plea.retainedCustodyMinutes} />
      ) : (
        <div className="rounded border border-dashed border-white/10 p-3 text-xs text-[var(--scorp-muted)]">
          Aucun chef en stratégie Transaction.
        </div>
      )}
      {scenarios.trial ? (
        <Cell label="Procès" fine={scenarios.trial.retainedFine} minutes={scenarios.trial.retainedCustodyMinutes} />
      ) : (
        <div className="rounded border border-dashed border-white/10 p-3 text-xs text-[var(--scorp-muted)]">
          Aucun chef en stratégie Procès.
        </div>
      )}
      {delta ? (
        <div className="rounded border border-[color-mix(in_srgb,var(--scorp-gold)_30%,transparent)] p-3">
          <p className="text-xs uppercase tracking-wide text-[var(--scorp-gold)]">Écart procès − transaction</p>
          <p className="mt-1 font-display text-lg text-white">
            {delta.retainedFine >= 0 ? "+" : ""}
            <PortalAnimatedNumber value={delta.retainedFine} /> $
          </p>
          <p className="text-xs text-[var(--scorp-muted)]">
            {delta.retainedCustodyMinutes >= 0 ? "+" : ""}
            {formatMinutes(Math.abs(delta.retainedCustodyMinutes))}
          </p>
        </div>
      ) : null}
    </div>
  );
}