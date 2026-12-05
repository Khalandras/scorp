import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyOrgToEngagementParams } from "@/lib/engagements/engagement-org-prefill";

describe("applyOrgToEngagementParams", () => {
  it("préremplit les parties client", () => {
    const out = applyOrgToEngagementParams(
      {
        legalName: "Humane Labs SA",
        displayName: "Humane",
        representativeName: "Dr Carambar",
      },
      { clientLegalName: "Ancien", missionObject: "Mission test" },
    );
    assert.equal(out.clientLegalName, "Humane Labs SA");
    assert.equal(out.clientRepresentativeName, "Dr Carambar");
    assert.equal(out.missionObject, "Mission test");
  });
});