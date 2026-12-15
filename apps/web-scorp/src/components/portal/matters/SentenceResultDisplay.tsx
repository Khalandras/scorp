import type { SentenceLine, SentenceOutput } from "@/lib/legal/sentence-engine";
import { formatCustodyMinutes, formatFine } from "@/lib/legal/seven-sentence/format";
import type { SentenceComputeResult, SentenceTierId, SentenceTierTotals } from "@/lib/legal/seven-sentence/types";
import {
  SENTENCE_SCHEMA_VERSION,
  SENTENCE_SCHEMA_VERSION_LEGACY_GLOBAL,
  TIER_LABELS,
} from "@/lib/legal/seven-sentence/types";

function isSentenceLine(v: unknown): v is SentenceLine {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.label === "string";
}

type LegacyGlobalResult = {
  schemaVersion: typeof SENTENCE_SCHEMA_VERSION_LEGACY_GLOBAL;
  lines: SentenceComputeResult["lines"];
  tiers: SentenceTierTotals[];
  maxFine: number;
  maxCustodyMinutes: number;
  disclaimer: string;
  activeTier?: SentenceTierId;
};

export type ParsedSentence =
  | { kind: "v1"; output: SentenceOutput }
  | { kind: "v2global"; output: LegacyGlobalResult; activeTier: SentenceTierId }
  | { kind: "v3"; output: SentenceComputeResult }
  | null;

export function parseSentenceOutput(raw: unknown): ParsedSentence {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  if (o.schemaVersion === SENTENCE_SCHEMA_VERSION && o.computeMode === "per_line") {
    return { kind: "v3", output: o as unknown as SentenceComputeResult };
  }

  if (o.schemaVersion === SENTENCE_SCHEMA_VERSION_LEGACY_GLOBAL && Array.isArray(o.tiers)) {
    const activeTier = (typeof o.activeTier === "string" ? o.activeTier : "nominal") as SentenceTierId;
    return { kind: "v2global", output: o as unknown as LegacyGlobalResult, activeTier };
  }

  if (!Array.isArray(o.lines)) return null;
  const lines = o.lines.filter(isSentenceLine);
  if (lines.length === 0) return null;
  return {
    kind: "v1",
    output: {
      lines,
      disclaimer:
        typeof o.disclaimer === "string"
          ? o.disclaimer
          : "Évaluation indicative. Seul le tribunal fixe la peine définitive.",
    },
  };
}

export function SentenceResultDisplay({
  parsed,
  clientView = false,
}: {
  parsed: ParsedSentence;
  clientView?: boolean;
}) {
  if (!parsed) {
    return <p className="text-sm text-[var(--scorp-muted)]">Évaluation ancien format ou illisible.</p>;
  }

  if (parsed.kind === "v1") {
    return <SentenceV1Display output={parsed.output} />;
  }
  if (parsed.kind === "v2global") {
    return (
      <SentenceV2GlobalDisplay
        result={parsed.output}
        activeTier={parsed.activeTier}
        clientView={clientView}
      />
    );
  }
  return <SentenceV3Display result={parsed.output} clientView={clientView} />;
}

function SentenceV1Display({ output }: { output: SentenceOutput }) {
  if (output.lines.length === 0) {
    return <p className="text-sm text-[var(--scorp-muted)]">Aucune ligne calculée.</p>;
  }

  return (
    <div className="space-y-3 text-sm">
      <p className="text-xs text-[var(--scorp-muted)]">Évaluation ancien format (barème seed).</p>
      <div className="overflow-x-auto">
      <table className="min-w-[320px] w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[var(--portal-border)] text-xs text-[var(--scorp-muted)]">
            <th className="py-2 pr-3 font-medium">Infraction</th>
            <th className="py-2 pr-3 font-medium">Peine</th>
            <th className="py-2 font-medium">Textes</th>
          </tr>
        </thead>
        <tbody>
          {output.lines.map((line) => (
            <tr key={`${line.offenseCode}-${line.label}`} className="border-b border-[var(--portal-border)]/60">
              <td className="py-2 pr-3 text-white">{line.label}</td>
              <td className="py-2 pr-3 text-[var(--scorp-muted)]">
                {formatRange(line.min, line.max, line.unit, line.penaltyType)}
              </td>
              <td className="py-2 text-xs text-[var(--scorp-gold-dim)]">{line.articles.join(" · ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="text-xs text-[var(--scorp-muted)]">{output.disclaimer}</p>
    </div>
  );
}

function SentenceV2GlobalDisplay({
  result,
  activeTier,
  clientView,
}: {
  result: LegacyGlobalResult;
  activeTier: SentenceTierId;
  clientView: boolean;
}) {
  const tier = result.tiers.find((t) => t.tier === activeTier) ?? result.tiers[2];

  if (clientView) {
    return (
      <div className="space-y-3 text-sm">
        <p className="text-white">
          Fourchette retenue : {formatFine(tier.totalFine)} · {formatCustodyMinutes(tier.totalCustodyMinutes)}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-[var(--scorp-muted)]">
          {result.lines.map((l) => (
            <li key={l.clientLineId}>
              {l.article} {l.label}
            </li>
          ))}
        </ul>
        <p className="text-xs text-[var(--scorp-muted)]">{result.disclaimer}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-sm">
      <p className="text-xs text-[var(--scorp-muted)]">Simulation globale (ancien format v2).</p>
      <div className="overflow-x-auto">
      <table className="min-w-[280px] w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--portal-border)] text-[var(--scorp-muted)]">
            <th className="py-1 pr-2">Palier</th>
            <th className="py-1 pr-2">Amende</th>
            <th className="py-1">UP</th>
          </tr>
        </thead>
        <tbody>
          {result.tiers.map((t) => (
            <tr
              key={t.tier}
              className={`border-b border-[var(--portal-border)]/50 ${t.tier === activeTier ? "text-[var(--scorp-gold)]" : ""}`}
            >
              <td className="py-1 pr-2">{t.labelFr}</td>
              <td className="py-1 pr-2">{formatFine(t.totalFine)}</td>
              <td className="py-1">{formatCustodyMinutes(t.totalCustodyMinutes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="text-xs text-[var(--scorp-muted)]">{result.disclaimer}</p>
    </div>
  );
}

function SentenceV3Display({
  result,
  clientView,
}: {
  result: SentenceComputeResult;
  clientView: boolean;
}) {
  if (clientView) {
    return (
      <div className="space-y-3 text-sm">
        <p className="text-white">
          Total retenu : {formatFine(result.retainedFine)} · {formatCustodyMinutes(result.retainedCustodyMinutes)}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-[var(--scorp-muted)]">
          {result.lines.map((l) => (
            <li key={l.clientLineId}>
              {l.article} {l.label}
              {l.aggravantLabels.length ? ` (${l.aggravantLabels.join(", ")})` : ""}
            </li>
          ))}
        </ul>
        <p className="text-xs text-[var(--scorp-muted)]">{result.disclaimer}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-sm">
      <p className="text-white">
        Total retenu : {formatFine(result.retainedFine)} · {formatCustodyMinutes(result.retainedCustodyMinutes)}
      </p>
      <ul className="space-y-2 text-xs text-[var(--scorp-muted)]">
        {result.lines.map((l) => (
          <li key={l.clientLineId}>
            <span className="text-white">
              {l.article} · {l.label}
            </span>{" "}
            · {TIER_LABELS[l.selectedTier]} · {formatFine(l.retainedFine)} /{" "}
            {formatCustodyMinutes(l.retainedCustodyMinutes)}
          </li>
        ))}
      </ul>
      <p className="text-xs text-[var(--scorp-muted)]">{result.disclaimer}</p>
    </div>
  );
}

function formatRange(
  min: number | null,
  max: number | null,
  unit: string | null,
  penaltyType: string,
) {
  const u = unit ?? "";
  if (min != null && max != null) return `${min}–${max} ${u} (${penaltyType})`;
  if (max != null) return `jusqu'à ${max} ${u}`;
  if (min != null) return `à partir de ${min} ${u}`;
  return penaltyType;
}