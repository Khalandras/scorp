import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergeEngagementParams, packageTotalFromParams } from "@/lib/contracts/engagements/engagement-params-base";

describe("packageTotalFromParams", () => {
  it("soustrait remiseUsd sur lineItems", () => {
    const params = mergeEngagementParams({
      lineItems: [{ id: "a", label: "Forfait", amountUsd: 3000 }],
      remiseUsd: 500,
    });
    assert.equal(packageTotalFromParams(params), 2500);
  });

  it("packageTotalOverride prime sur remise", () => {
    const params = mergeEngagementParams({
      lineItems: [{ id: "a", label: "Forfait", amountUsd: 3000 }],
      remiseUsd: 500,
      packageTotalOverride: 2800,
    });
    assert.equal(packageTotalFromParams(params), 2800);
  });
});