"use client";

import type { SentenceComputeResult } from "@/lib/legal/seven-sentence/types";
import { formatCustodyMinutes, formatFine } from "@/lib/legal/seven-sentence/format";
import type { ScenarioId, ScenarioState } from "@/components/portal/sentence/sentence-workspace-types";

export function SentenceScenarioBar({
  scenarios,
  focused,
  resultA,
  resultB,
  onFocus,
}: {
  scenarios: ScenarioState[];
  focused: ScenarioId;
  resultA: SentenceComputeResult | null;
  resultB: SentenceComputeResult | null;
  onFocus: (id: ScenarioId) => void;
}) {
  let deltaFine: number | null = null;
  let deltaMin: number | null = null;
  if (resultA && resultB) {
    deltaFine = resultB.retainedFine - resultA.retainedFine;
    deltaMin = resultB.retainedCustodyMinutes - resultA.retainedCustodyMinutes;
  }

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-[var(--portal-border)] pb-3 text-xs">
      {scenarios.map((sc) => {
        const r = sc.id === "A" ? resultA : resultB;
        const total =
          r != null ? `${formatFine(r.retainedFine)} · ${formatCustodyMinutes(r.retainedCustodyMinutes)}` : "—";
        return (
          <button
            key={sc.id}
            type="button"
            onClick={() => onFocus(sc.id)}
            className={
              focused === sc.id
                ? "rounded border border-[var(--scorp-gold)] px-3 py-1.5 text-left text-[var(--scorp-gold)]"
                : "rounded border border-transparent px-3 py-1.5 text-left text-[var(--scorp-muted)] hover:text-white"
            }
          >
            <span className="block font-medium">Scénario {sc.id}</span>
            <span className="block text-[10px] opacity-80">{total}</span>
          </button>
        );
      })}
      {resultA && resultB ? (
        <span className="text-[var(--scorp-muted)]">
          Δ B−A :{" "}
          {deltaFine != null ? `${deltaFine >= 0 ? "+" : "−"}${formatFine(Math.abs(deltaFine))}` : "—"} ·{" "}
          {deltaMin != null
            ? `${deltaMin >= 0 ? "+" : "−"}${formatCustodyMinutes(Math.abs(deltaMin))}`
            : "—"}
        </span>
      ) : null}
    </div>
  );
}