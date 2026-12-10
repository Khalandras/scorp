import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeOrgHealthStatus } from "@/lib/portal/crm-health";
import { EngagementInstallmentStatus, OrgCrmStage } from "@khalandras/db-scorp";

describe("computeOrgHealthStatus", () => {
  const now = new Date("2026-06-01T12:00:00Z");

  it("red sur OVERDUE", () => {
    const r = computeOrgHealthStatus(
      {
        crmStage: OrgCrmStage.ACTIVE,
        lastInteractionAt: now,
        installments: [{ status: EngagementInstallmentStatus.OVERDUE, dueAt: now }],
        finalEngagements: [],
      },
      now,
    );
    assert.equal(r.status, "red");
  });

  it("orange sur inactivité", () => {
    const old = new Date(now.getTime() - 11 * 24 * 60 * 60 * 1000);
    const r = computeOrgHealthStatus(
      {
        crmStage: OrgCrmStage.ACTIVE,
        lastInteractionAt: old,
        installments: [],
        finalEngagements: [],
      },
      now,
    );
    assert.equal(r.status, "orange");
  });
});