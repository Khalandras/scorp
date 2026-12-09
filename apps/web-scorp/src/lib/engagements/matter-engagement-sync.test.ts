import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyMatterToEngagementParams, buildMatterRefLabel } from "./matter-engagement-sync";

describe("matter-engagement-sync", () => {
  it("buildMatterRefLabel", () => {
    assert.equal(buildMatterRefLabel({ number: "MAT-1", title: "Affaire test" }), "MAT-1 · Affaire test");
  });

  it("applyMatterToEngagementParams active evidenceBinder", () => {
    const out = applyMatterToEngagementParams({}, { number: "MAT-2", title: "T" });
    assert.equal(out.matterRef, "MAT-2 · T");
    assert.equal((out.modules as Record<string, boolean>).evidenceBinder, true);
  });
});