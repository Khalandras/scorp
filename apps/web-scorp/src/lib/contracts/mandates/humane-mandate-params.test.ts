import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  HUMANE_MANDATE_DEFAULTS,
  packageTotal,
  resolveHumaneMandateParams,
} from "@/lib/contracts/mandates/humane-mandate-params";

describe("humaneMandateParams", () => {
  it("défauts package 180k", () => {
    const p = resolveHumaneMandateParams({});
    assert.equal(
      packageTotal(p),
      HUMANE_MANDATE_DEFAULTS.amountMandatStrategique +
        HUMANE_MANDATE_DEFAULTS.amountMediaTraining +
        HUMANE_MANDATE_DEFAULTS.amountCelluleCrise,
    );
  });

  it("override total", () => {
    const p = resolveHumaneMandateParams({ packageTotalOverride: 200_000, amountMandatStrategique: 1 });
    assert.equal(packageTotal(p), 200_000);
  });
});