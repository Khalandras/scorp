import type { OrgServiceOfferingApprovalStatus } from "@khalandras/db-scorp";
import { normalizeOfferingKind, type SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";

export type SendOfferingsError =
  | "empty_offerings"
  | "unapproved_line"
  | "unapproved_org_offering";

export type OfferingApprovalRow = {
  id: string;
  approvalStatus: OrgServiceOfferingApprovalStatus;
};

export function validateOfferingsForSend(
  lines: SelectedOfferingLine[],
  offeringsById: Map<string, OfferingApprovalRow>,
): { ok: true } | { ok: false; error: SendOfferingsError; labels?: string[] } {
  if (lines.length === 0) {
    return { ok: false, error: "empty_offerings" };
  }

  const badLabels: string[] = [];

  for (const line of lines) {
    const kind = normalizeOfferingKind(line);
    if (kind === "cabinet_sector") continue;
    if (kind === "ad_hoc") {
      badLabels.push(line.label);
      continue;
    }
    const key = line.offeringId ?? line.id;
    const row = offeringsById.get(key);
    if (!row || row.approvalStatus !== "APPROVED") {
      badLabels.push(line.label);
    }
  }

  if (badLabels.length === 0) return { ok: true };
  const hasAdHoc = lines.some((l) => normalizeOfferingKind(l) === "ad_hoc");
  return {
    ok: false,
    error: hasAdHoc ? "unapproved_line" : "unapproved_org_offering",
    labels: badLabels,
  };
}