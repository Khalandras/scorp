"use client";

import type { SevenAggravant } from "@/lib/legal/seven-sentence/types";
import { TIER_LABELS, type SentenceLineResult, type SentenceTierId } from "@/lib/legal/seven-sentence/types";
import { formatCustodyMinutes, formatFine } from "@/lib/legal/seven-sentence/format";
import type { WorkspaceLine } from "@/components/portal/sentence/sentence-workspace-types";

const TIER_ORDER: SentenceTierId[] = ["min1", "min2", "nominal", "aggravated", "maximal"];

export function SentenceChargeRow({
  line,
  aggravants,
  lineResult,
  selectedTier,
  onTierChange,
  onChange,
  onRemove,
}: {
  line: WorkspaceLine;
  aggravants: SevenAggravant[];
  lineResult?: SentenceLineResult;
  selectedTier: SentenceTierId;
  onTierChange: (tier: SentenceTierId) => void;
  onChange: (next: WorkspaceLine) => void;
  onRemove: () => void;
}) {
  const maxFine = lineResult?.maxFine ?? 0;
  const maxMinutes = lineResult?.maxCustodyMinutes ?? 0;
  const retainedFine = lineResult?.retainedFine;
  const retainedMinutes = lineResult?.retainedCustodyMinutes;

  return (
    <div className="rounded border border-[var(--portal-border)] p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium text-white">
            {line.article} · {line.label}
          </p>
          <p className="text-xs text-[var(--scorp-muted)]">{line.category}</p>
        </div>
        <button type="button" className="text-xs text-red-300 hover:underline" onClick={onRemove}>
          Retirer
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-xs">
          Qté
          <input
            type="number"
            min={1}
            max={99}
            className="w-14 rounded border border-white/10 bg-black/30 px-2 py-1"
            value={line.qty}
            onChange={(e) => onChange({ ...line, qty: Math.max(1, Number(e.target.value) || 1) })}
          />
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={line.attempt}
            onChange={(e) => onChange({ ...line, attempt: e.target.checked })}
          />
          Tentative
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={line.complicity}
            onChange={(e) => onChange({ ...line, complicity: e.target.checked })}
          />
          Complicité
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={line.lawyerPresent}
            onChange={(e) => onChange({ ...line, lawyerPresent: e.target.checked })}
          />
          Avocat (ligne)
        </label>
      </div>
      {aggravants.length > 0 ? (
        <div className="mt-2 space-y-1">
          <p className="text-xs text-[var(--scorp-muted)]">Aggravantes</p>
          {aggravants.map((ag) => (
            <label key={ag.id} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={line.aggravantIds.includes(ag.id)}
                onChange={(e) => {
                  const set = new Set(line.aggravantIds);
                  if (e.target.checked) set.add(ag.id);
                  else set.delete(ag.id);
                  onChange({ ...line, aggravantIds: [...set] });
                }}
              />
              {ag.label}
            </label>
          ))}
        </div>
      ) : null}
      <div className="mt-3">
        <p className="text-xs text-[var(--scorp-muted)]">Palier retenu (chef)</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {TIER_ORDER.map((t) => {
            const active = t === selectedTier;
            const ineligible = lineResult && t === selectedTier && !lineResult.tierEligible;
            return (
              <button
                key={t}
                type="button"
                title={ineligible ? lineResult?.tierIneligibleReason : undefined}
                onClick={() => onTierChange(t)}
                className={`rounded border px-2 py-0.5 text-[10px] font-portal-mono ${
                  active
                    ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
                    : "border-white/10 text-[var(--scorp-muted)] hover:border-white/25"
                } ${ineligible ? "opacity-60" : ""}`}
              >
                {TIER_LABELS[t]}
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-2 text-xs text-[var(--scorp-gold-dim)]">
        Max : {formatFine(maxFine)} · {formatCustodyMinutes(maxMinutes)}
        {retainedFine != null ? (
          <>
            {" "}
            · Retenu : {formatFine(retainedFine)} · {formatCustodyMinutes(retainedMinutes ?? 0)}
          </>
        ) : null}
      </p>
    </div>
  );
}