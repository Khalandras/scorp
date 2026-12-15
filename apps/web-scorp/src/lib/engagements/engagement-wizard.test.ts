import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deriveEngagementWizardStep } from "@/lib/engagements/engagement-wizard";

describe("deriveEngagementWizardStep", () => {
  it("sans org → structure", () => {
    assert.equal(
      deriveEngagementWizardStep({ organizationId: null, engagementId: "e1", status: "DRAFT" }),
      "structure",
    );
  });
  it("FINAL → documents", () => {
    assert.equal(
      deriveEngagementWizardStep({
        organizationId: "org-1",
        engagementId: "e1",
        status: "FINAL",
      }),
      "documents",
    );
  });
});