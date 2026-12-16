import { applyTier } from "@/lib/legal/seven-sentence/tiers";
import type { SevenInfraction } from "@/lib/legal/seven-sentence/types";

export function infractionBannerSummary(inf: SevenInfraction): {
  category: string;
  fineNominal: number;
  custodyNominalMinutes: number;
  label: string;
} {
  const nominal = applyTier(inf.fineBase, inf.custodyMinutesBase, "nominal");
  return {
    category: inf.category,
    fineNominal: nominal.fine,
    custodyNominalMinutes: nominal.minutes,
    label: inf.label,
  };
}