import { formatUsd } from "@/content/honoraires";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import {
  billingCadenceLabelFr,
  grossPackageTotalFromParams,
  isEngagementProBono,
  resolveEngagementDureeSemaines,
} from "@/lib/contracts/engagements/engagement-params-base";
import { engagementSectionIdFromTitle } from "@/lib/contracts/engagements/engagement-markdown-html";

export type MandatPublicSectionLink = { id: string; label: string };

export type MandatPublicPreviewSummary = {
  totalLabel: string;
  billingLabel: string;
  durationLabel: string | null;
  missionExcerpt: string | null;
  sections: MandatPublicSectionLink[];
};

export function buildMandatPublicPreviewSummary(
  params: EngagementParams,
  sectionTitles: string[],
): MandatPublicPreviewSummary {
  const proBono = isEngagementProBono(params);
  const gross = grossPackageTotalFromParams(params);
  const mission = String(params.missionObject ?? "").trim();
  let missionExcerpt: string | null = null;
  if (mission) {
    missionExcerpt = mission.length > 200 ? `${mission.slice(0, 197).trim()}…` : mission;
  }

  const weeks = resolveEngagementDureeSemaines(params);
  const durationLabel =
    weeks != null && weeks > 0 ? `${weeks} semaine${weeks > 1 ? "s" : ""}` : null;

  return {
    totalLabel: proBono ? "Pro bono (0 $)" : formatUsd(gross),
    billingLabel: proBono
      ? "Sans facturation"
      : billingCadenceLabelFr(
          typeof params.billingCadence === "string" ? params.billingCadence : undefined,
        ),
    durationLabel,
    missionExcerpt,
    sections: sectionTitles.map((label) => ({
      id: engagementSectionIdFromTitle(label),
      label,
    })),
  };
}