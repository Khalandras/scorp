import type { SentenceTierId, SentenceTierTotals, SevenCategory } from "@/lib/legal/seven-sentence/types";
import { TIER_LABELS } from "@/lib/legal/seven-sentence/types";

const MULTIPLIERS: Record<SentenceTierId, number> = {
  min1: 0.2,
  min2: 0.4,
  nominal: 0.6,
  aggravated: 0.8,
  maximal: 1,
};

const DECISION_HINTS: Record<SentenceTierId, string> = {
  min1: "CS - Procureurs",
  min2: "CS - Procureurs",
  nominal: "BASE",
  aggravated: "Juge - Procureur - CS",
  maximal: "Juge",
};

const TIER_ORDER: SentenceTierId[] = ["min1", "min2", "nominal", "aggravated", "maximal"];

export function tierMultiplier(tier: SentenceTierId): number {
  return MULTIPLIERS[tier];
}

export function decisionHintForTier(tier: SentenceTierId): string {
  return DECISION_HINTS[tier];
}

export function applyTier(maxFine: number, maxCustodyMinutes: number, tier: SentenceTierId): {
  fine: number;
  minutes: number;
} {
  const mult = MULTIPLIERS[tier];
  return {
    fine: Math.round(maxFine * mult),
    minutes: Math.round(maxCustodyMinutes * mult),
  };
}

export function isTierEligible(
  tier: SentenceTierId,
  opts: { globalLawyer: boolean; lawyerOnLine: boolean },
): { eligible: boolean; ineligibleReason?: string } {
  if (tier !== "min1" && tier !== "min2") return { eligible: true };
  if (opts.globalLawyer || opts.lawyerOnLine) return { eligible: true };
  return {
    eligible: false,
    ineligibleReason:
      "Palier minimal réservé en général avec avocat (délit mineur : amende nominale sans avocat).",
  };
}

/** Référence Sheet : paliers sur total dossier (legacy v2). */
export function buildTiers(
  maxFine: number,
  maxCustodyMinutes: number,
  opts: {
    globalLawyer: boolean;
    hasDelitMineur: boolean;
    hasCrime: boolean;
    hasDelitMajeur: boolean;
  },
): SentenceTierTotals[] {
  return TIER_ORDER.map((tier) => {
    const mult = MULTIPLIERS[tier];
    let eligible = true;
    let ineligibleReason: string | undefined;
    if ((tier === "min1" || tier === "min2") && !opts.globalLawyer) {
      eligible = false;
      ineligibleReason =
        "Palier minimal réservé en général avec avocat (délit mineur : amende nominale sans avocat).";
    }
    return {
      tier,
      labelFr: TIER_LABELS[tier],
      totalFine: Math.round(maxFine * mult),
      totalCustodyMinutes: Math.round(maxCustodyMinutes * mult),
      decisionHint: DECISION_HINTS[tier],
      eligible,
      ineligibleReason,
    };
  });
}

export function tierRequiresJudge(flags: {
  hasCrime: boolean;
  hasDelitMajeur: boolean;
  maxFine: number;
}): boolean {
  return flags.hasCrime || flags.hasDelitMajeur || flags.maxFine >= 5000;
}

export function normalizeSelectedTier(tier: SentenceTierId | undefined): SentenceTierId {
  if (tier && tier in MULTIPLIERS) return tier;
  return "nominal";
}