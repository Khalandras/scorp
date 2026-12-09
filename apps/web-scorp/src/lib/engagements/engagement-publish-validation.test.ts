import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import { mergeEngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import {
  assertEngagementPublishable,
  balancePaymentSchedulePercents,
  EngagementPublishError,
} from "./engagement-publish-validation";

describe("assertEngagementPublishable", () => {
  it("rejette un échéancier percent ≠ 100", () => {
    const params = mergeEngagementParams(
      {
        paymentSchedule: [
          { id: "a", kind: "percent", value: 40, label: "A", dueRule: "on_sign" },
          { id: "b", kind: "percent", value: 50, label: "B", dueRule: "on_sign" },
        ],
      },
      {},
    ) as EngagementParams;
    assert.throws(() => assertEngagementPublishable(params), EngagementPublishError);
  });

  it("accepte percent = 100", () => {
    const params = mergeEngagementParams(
      {
        lineItems: [{ id: "x", label: "Honoraires", amountUsd: 1000 }],
        paymentSchedule: [
          { id: "a", kind: "percent", value: 60, label: "A", dueRule: "on_sign" },
          { id: "b", kind: "percent", value: 40, label: "B", dueRule: "on_sign" },
        ],
      },
      {},
    ) as EngagementParams;
    assert.doesNotThrow(() => assertEngagementPublishable(params));
  });

  it("rejette net financier négatif", () => {
    const params = mergeEngagementParams(
      {
        lineItems: [{ id: "x", label: "X", amountUsd: 100 }],
        inKindBenefits: [
          {
            id: "1",
            category: "custom_barter",
            title: "Y",
            quotaLabel: "q",
            estimatedValueUsd: 500,
            deductFromTotal: true,
            fallbackPenaltyUsd: 0,
            beneficiariesScope: "Cabinet",
          },
        ],
      },
      {},
    ) as EngagementParams;
    assert.throws(() => assertEngagementPublishable(params), EngagementPublishError);
  });
});

describe("balancePaymentSchedulePercents", () => {
  it("répartit le delta sur la dernière tranche percent", () => {
    const out = balancePaymentSchedulePercents([
      { id: "a", kind: "percent", value: 40, label: "A", dueRule: "on_sign" },
      { id: "b", kind: "percent", value: 50, label: "B", dueRule: "on_sign" },
    ]);
    assert.equal(out[1].value, 60);
  });
});