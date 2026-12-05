import type { OrgServiceOfferingApprovalStatus } from "@khalandras/db-scorp";
import type { InterOrgActivationMode } from "@khalandras/db-scorp";
import { normalizeOfferingKind, type SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";
import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";

export type ActivationValidationError =
  | "empty_offerings"
  | "unapproved_line"
  | "unapproved_org_offering"
  | "invalid_line"
  | "too_many_articles";

const MAX_CUSTOM_ARTICLES = 12;
const MAX_ARTICLE_LEN = 4000;

type CatalogMap = Map<string, { id: string; approvalStatus: OrgServiceOfferingApprovalStatus }>;

export function validateOfferingsForActivation(
  mode: InterOrgActivationMode,
  lines: SelectedOfferingLine[],
  catalogMap: CatalogMap,
  articles: B2bCustomArticle[] = [],
): { ok: true } | { ok: false; error: ActivationValidationError } {
  if (lines.length === 0 && articles.length === 0) {
    return { ok: false, error: "empty_offerings" };
  }
  if (articles.length > MAX_CUSTOM_ARTICLES) {
    return { ok: false, error: "too_many_articles" };
  }
  for (const a of articles) {
    if (!a.title?.trim() || !a.body?.trim()) return { ok: false, error: "invalid_line" };
    if (a.body.length > MAX_ARTICLE_LEN) return { ok: false, error: "invalid_line" };
  }

  const strict = mode === "ASYNC";
  let hasAdHoc = false;
  for (const line of lines) {
    if (!line.label?.trim()) return { ok: false, error: "invalid_line" };
    const kind = normalizeOfferingKind(line);
    if (kind === "ad_hoc") hasAdHoc = true;
    if (kind === "org_catalog") {
      const id = line.offeringId ?? line.id;
      const row = catalogMap.get(id);
      if (strict && (!row || row.approvalStatus !== "APPROVED")) {
        return { ok: false, error: "unapproved_org_offering" };
      }
    }
  }
  if (strict && hasAdHoc) {
    return { ok: false, error: "unapproved_line" };
  }
  return { ok: true };
}