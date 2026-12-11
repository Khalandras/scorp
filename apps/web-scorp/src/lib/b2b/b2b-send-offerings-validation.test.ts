import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateOfferingsForSend } from "@/lib/b2b/b2b-send-offerings-validation";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";

describe("validateOfferingsForSend", () => {
  it("refuse liste vide", () => {
    const r = validateOfferingsForSend([], new Map());
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.error, "empty_offerings");
  });

  it("accepte cabinet_sector", () => {
    const lines: SelectedOfferingLine[] = [
      { kind: "cabinet_sector", id: "s1", label: "Dépannage", unitPrice: 100, grilleLineId: "x" },
    ];
    const r = validateOfferingsForSend(lines, new Map());
    assert.equal(r.ok, true);
  });

  it("refuse ad_hoc", () => {
    const lines: SelectedOfferingLine[] = [
      { kind: "ad_hoc", id: "a1", label: "Libre", unitPrice: 50 },
    ];
    const r = validateOfferingsForSend(lines, new Map());
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.error, "unapproved_line");
  });

  it("accepte org_catalog si la ligne existe", () => {
    const lines: SelectedOfferingLine[] = [
      { kind: "org_catalog", id: "off-1", offeringId: "off-1", label: "Catering", unitPrice: 200 },
    ];
    const map = new Map([["off-1", { id: "off-1", approvalStatus: "DRAFT" as const }]]);
    const r = validateOfferingsForSend(lines, map);
    assert.equal(r.ok, true);
  });

  it("refuse org_catalog introuvable", () => {
    const lines: SelectedOfferingLine[] = [
      { kind: "org_catalog", id: "off-1", offeringId: "off-1", label: "Catering", unitPrice: 200 },
    ];
    const r = validateOfferingsForSend(lines, new Map());
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.error, "unapproved_org_offering");
  });
});