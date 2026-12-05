import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hashEngagementParams } from "@/lib/contracts/engagements/engagement-params-hash";
import { resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";

describe("engagement-params-hash", () => {
  it("hash stable", () => {
    const a = resolveEngagementParams("humane_labs", { amountMandatStrategique: 100_000 });
    const b = resolveEngagementParams("humane_labs", { amountMandatStrategique: 100_000 });
    assert.equal(hashEngagementParams(a), hashEngagementParams(b));
  });
});