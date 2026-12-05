import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateOfferingsForActivation } from "@/lib/b2b/b2b-activation-validation";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";

describe("validateOfferingsForActivation", () => {
  it("autorise ad hoc en co-présent", () => {
    const lines: SelectedOfferingLine[] = [
      { kind: "ad_hoc", id: "1", label: "Réparations offertes", unitPrice: 0, lineType: "in_kind_quota" },
    ];
    const r = validateOfferingsForActivation("CO_PRESENT_ATTEST", lines, new Map(), []);
    assert.equal(r.ok, true);
  });

  it("refuse ad hoc en async", () => {
    const lines: SelectedOfferingLine[] = [
      { kind: "ad_hoc", id: "1", label: "Ligne", unitPrice: 100 },
    ];
    const r = validateOfferingsForActivation("ASYNC", lines, new Map(), []);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.error, "unapproved_line");
  });
});