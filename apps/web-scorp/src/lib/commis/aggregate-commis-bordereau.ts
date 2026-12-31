import type { CommisBordereauRow } from "@/lib/commis/fetch-commis-bordereau";
import { commisPresenceLineBreakdown } from "@/lib/commis/commis-billing";
import {
  defaultCommisBaremeAmounts,
  type CommisBaremeAmounts,
} from "@/lib/commis/commis-bareme";

const CABINET_LABEL = "S·CORP";

export type BordereauActRow = Omit<
  CommisBordereauRow,
  "lawyerName" | "id" | "primaryPresenceId"
> & {
  actId: string;
  lawyerNames: string[];
  displayLawyers: string;
  attendeeCount: number;
  hasPending: boolean;
};

function lawyerDisplayName(row: Pick<CommisBordereauRow, "lawyerName">): string {
  return row.lawyerName;
}

export function formatBordereauLawyersColumn(lawyerNames: string[]): string {
  const unique = [...new Set(lawyerNames.map((n) => n.trim()).filter(Boolean))];
  if (unique.length === 0) return CABINET_LABEL;
  return `${CABINET_LABEL} · ${unique.join(" · ")}`;
}

/**
 * Regroupe les présences : une ligne bordereau par acte principal (+ co-commis liés).
 */
export function aggregateCommisBordereauActs(
  rows: CommisBordereauRow[],
  bareme: CommisBaremeAmounts = defaultCommisBaremeAmounts(),
): BordereauActRow[] {
  const primaryRows = rows.filter((r) => !r.primaryPresenceId);

  return primaryRows.map((primary) => {
    const coRows = rows.filter((r) => r.primaryPresenceId === primary.id);
    const group = [primary, ...coRows];
    const lawyerNames = group.map(lawyerDisplayName);
    const breakdown = commisPresenceLineBreakdown(
      {
        actComparution: primary.actComparution,
        pleaStatus: primary.pleaStatus,
        trialStatus: primary.trialStatus,
      },
      bareme,
    );
    const hasPending =
      primary.pleaStatus === "PENDING" ||
      primary.trialStatus === "PENDING" ||
      breakdown.plea === null ||
      breakdown.trial === null;

    return {
      actId: primary.id,
      startedAt: primary.startedAt,
      endedAt: primary.endedAt,
      location: primary.location,
      unitOrAgency: primary.unitOrAgency,
      agentPresent: primary.agentPresent,
      actComparution: primary.actComparution,
      pleaStatus: primary.pleaStatus,
      trialStatus: primary.trialStatus,
      clientName: primary.clientName,
      clientRecordId: primary.clientRecordId,
      matterNumber: primary.matterNumber,
      matterId: primary.matterId,
      matterTitle: primary.matterTitle,
      matterClosedAt: primary.matterClosedAt,
      breakdown,
      hasPending,
      lawyerNames,
      displayLawyers: formatBordereauLawyersColumn(lawyerNames),
      attendeeCount: group.length,
    };
  });
}

export function commisBordereauActsCabinetTotal(acts: BordereauActRow[]): number {
  return acts.reduce((sum, a) => sum + a.breakdown.total, 0);
}