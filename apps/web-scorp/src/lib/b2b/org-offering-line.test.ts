import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatOrgOfferingChipLabel,
  orgOfferingToSelectedLine,
  parseOrgOfferingBody,
} from "@/lib/b2b/org-offering-line";
import { defaultLineType } from "@/lib/b2b/b2b-line-types";

describe("org-offering-line", () => {
  it("map remise catalogue vers selected line", () => {
    const line = orgOfferingToSelectedLine(
      {
        id: "o1",
        label: "Remise partenaire",
        description: "Sur facturation",
        unitPrice: 0,
        unit: "forfait",
        lineType: "discount",
        termsJson: { discountPercent: 30 },
      },
      "a_to_b",
    );
    assert.equal(line.lineType, "discount");
    assert.equal(line.discountPercent, 30);
    assert.equal(line.unitPrice, 0);
    assert.equal(line.direction, "a_to_b");
  });

  it("format chip remise sans USD", () => {
    const chip = formatOrgOfferingChipLabel({
      id: "o1",
      label: "Remise",
      description: "",
      unitPrice: 0,
      unit: "forfait",
      lineType: "discount",
      termsJson: { discountPercent: 30 },
    });
    assert.ok(chip.includes("30 %"));
    assert.ok(!chip.includes("USD"));
  });

  it("direction b_to_a sur catalogue B", () => {
    const line = orgOfferingToSelectedLine(
      {
        id: "o2",
        label: "Réparations",
        description: "",
        unitPrice: 400,
        unit: "forfait",
        lineType: "money",
      },
      "b_to_a",
    );
    assert.equal(line.direction, "b_to_a");
    assert.equal(line.unitPrice, 400);
  });

  it("parseOrgOfferingBody remise", () => {
    const r = parseOrgOfferingBody({
      label: "Remise 15 %",
      lineType: "discount",
      termsJson: { discountPercent: 15 },
    });
    assert.equal(r.ok, true);
    if (r.ok) {
      assert.equal(r.data.lineType, "discount");
      assert.equal(r.data.unitPrice, 0);
    }
  });
});

describe("defaultLineType discount infer", () => {
  it("infère discount depuis discountPercent", () => {
    assert.equal(defaultLineType({ discountPercent: 30, unitPrice: 30 }), "discount");
  });
});