"use client";

import type { SentenceComputeResult } from "@/lib/legal/seven-sentence/types";
import { TIER_LABELS } from "@/lib/legal/seven-sentence/types";
import { sentenceGlobalLawyerLabel } from "@/content/facade-sentence";
import { formatCustodyMinutes, formatFine } from "@/lib/legal/seven-sentence/format";

export function SentenceRetainedSummary({
  result,
  globalLawyer,
}: {
  result: SentenceComputeResult | null;
  globalLawyer?: boolean;
}) {
  if (!result || result.lines.length === 0) {
    return (
      <p className="text-sm text-[var(--scorp-muted)]">Ajoutez des chefs et choisissez un palier par ligne.</p>
    );
  }

  return (
    <div className="space-y-3 text-sm">
      <p className="text-lg text-white">
        Total retenu : {formatFine(result.retainedFine)} · {formatCustodyMinutes(result.retainedCustodyMinutes)}
      </p>
      <p className="text-xs text-[var(--scorp-muted)]">
        Maximum dossier : {formatFine(result.maxFine)} · {formatCustodyMinutes(result.maxCustodyMinutes)}
      </p>
      {globalLawyer ? (
        <>
          <p className="text-xs text-[var(--scorp-gold)]">{sentenceGlobalLawyerLabel}</p>
          <p className="text-xs text-[var(--scorp-muted)]">
            Sous-total chefs (avant −10 %) :{" "}
            {formatFine(result.lines.reduce((a, l) => a + l.retainedFine, 0))} ·{" "}
            {formatCustodyMinutes(result.lines.reduce((a, l) => a + l.retainedCustodyMinutes, 0))}
          </p>
        </>
      ) : null}
      <ul className="space-y-2 text-xs text-[var(--scorp-muted)]">
        {result.lines.map((l) => (
          <li key={l.clientLineId} className="rounded border border-[var(--portal-border)]/60 p-2">
            <span className="text-white">
              {l.article} · {l.label}
            </span>
            <span className="ml-1 text-[var(--scorp-gold)]">{TIER_LABELS[l.selectedTier]}</span>
            <div>
              {formatFine(l.retainedFine)} · {formatCustodyMinutes(l.retainedCustodyMinutes)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}