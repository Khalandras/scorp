import type { Offense, SentenceRule } from "@khalandras/db-scorp";

export type SentenceInput = {
  isMinor: boolean;
  recidivism: boolean;
  attemptOrComplicity: boolean;
  offenseIds: string[];
};

export type SentenceLine = {
  offenseCode: string;
  label: string;
  penaltyType: string;
  min: number | null;
  max: number | null;
  unit: string | null;
  articles: string[];
};

export type SentenceOutput = {
  lines: SentenceLine[];
  disclaimer: string;
};

export function computeSentenceEstimate(
  offenses: (Offense & { rules: SentenceRule[] })[],
  input: SentenceInput,
): SentenceOutput {
  const lines: SentenceLine[] = [];
  const selected = offenses.filter((o) => input.offenseIds.includes(o.id));

  for (const offense of selected) {
    const rule = offense.rules[0];
    if (!rule) continue;
    let min = rule.minValue ?? null;
    let max = rule.maxValue ?? null;
    if (input.recidivism && min != null && max != null) {
      const mulMin = rule.recidivismMultiplierMin ?? 1.2;
      const mulMax = rule.recidivismMultiplierMax ?? 1.5;
      min = Math.round(min * mulMin * 100) / 100;
      max = Math.round(max * mulMax * 100) / 100;
    }
    if (input.isMinor && max != null) {
      max = Math.round((max * 2) / 3 * 100) / 100;
      if (min != null) min = Math.round((min * 2) / 3 * 100) / 100;
    }
    if (input.attemptOrComplicity) {
      // même échelle que l'infraction (art. 1.2.1 C)
    }
    lines.push({
      offenseCode: offense.code,
      label: offense.label,
      penaltyType: rule.penaltyType,
      min,
      max,
      unit: rule.unit,
      articles: [offense.codePenalRef, offense.sentenceBookRef].filter(Boolean) as string[],
    });
  }

  return {
    lines,
    disclaimer:
      "Évaluation indicative fondée sur le Code pénal et le barème interne S·CORP. Seul le tribunal de Los Santos fixe la peine définitive.",
  };
}
