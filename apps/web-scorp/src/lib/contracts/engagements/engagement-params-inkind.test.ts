import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mergeEngagementParams,
  netFinancialTotalFromParams,
  paymentSchedulePercentSum,
  type EngagementParams,
} from "@/lib/contracts/engagements/engagement-params-base";

describe("inKind et paymentSchedule", () => {
  it("calcule le net financier après déduction nature", () => {
    const params = mergeEngagementParams(
      {
        lineItems: [{ id: "a", label: "Forfait", amountUsd: 100_000 }],
        inKindBenefits: [
          {
            id: "1",
            category: "custom_barter",
            title: "Test",
            quotaLabel: "x",
            estimatedValueUsd: 20_000,
            deductFromTotal: true,
            fallbackPenaltyUsd: 25_000,
            beneficiariesScope: "Cabinet",
          },
        ],
      },
      {},
    ) as EngagementParams;
    assert.equal(netFinancialTotalFromParams(params), 80_000);
  });

  it("somme les pourcentages d'échéancier", () => {
    const params = mergeEngagementParams(
      {
        paymentSchedule: [
          { id: "1", label: "A", kind: "percent", value: 50, dueRule: "on_sign" },
          { id: "2", label: "B", kind: "percent", value: 50, dueRule: "days_after_sign", dueOffset: 30 },
        ],
      },
      {},
    ) as EngagementParams;
    assert.equal(paymentSchedulePercentSum(params), 100);
  });
});