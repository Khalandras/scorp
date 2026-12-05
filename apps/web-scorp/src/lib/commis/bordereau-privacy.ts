import type { BordereauActRow } from "@/lib/commis/aggregate-commis-bordereau";
import type { CommisBordereauRow } from "@/lib/commis/fetch-commis-bordereau";

export type BordereauPrivacyRow = CommisBordereauRow & {
  clientRecordId: string | null;
  displayClientName: string;
};

export type BordereauActPrivacyRow = BordereauActRow & {
  displayClientName: string;
};

export function assignBordereauClientPseudonyms(
  rows: CommisBordereauRow[],
  anonymize: boolean,
): BordereauPrivacyRow[] {
  if (!anonymize) {
    return rows.map((r) => ({
      ...r,
      clientRecordId: r.clientRecordId ?? null,
      displayClientName: r.clientName,
    }));
  }

  const ids = [...new Set(rows.map((r) => r.clientRecordId).filter(Boolean))] as string[];
  ids.sort();
  const map = new Map<string, string>();
  ids.forEach((id, i) => map.set(id, `P-${String(i + 1).padStart(2, "0")}`));

  return rows.map((r) => ({
    ...r,
    clientRecordId: r.clientRecordId ?? null,
    displayClientName: r.clientRecordId
      ? (map.get(r.clientRecordId) ?? "P-?")
      : "P-?",
  }));
}

export function assignBordereauActPseudonyms(
  acts: BordereauActRow[],
  anonymize: boolean,
): BordereauActPrivacyRow[] {
  const pseudoRows = assignBordereauClientPseudonyms(
    acts.map((a) => ({
      ...a,
      id: a.actId,
      lawyerName: a.displayLawyers,
      primaryPresenceId: null,
    })),
    anonymize,
  );
  return acts.map((act, i) => ({
    ...act,
    displayClientName: pseudoRows[i]!.displayClientName,
  }));
}