import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { shiftCommisPresencesForOpenedAtDelta } from "@/lib/commis/shift-commis-for-opened-at";

describe("shiftCommisPresencesForOpenedAtDelta", () => {
  it("delta nul ne fait rien", async () => {
    const r = await shiftCommisPresencesForOpenedAtDelta("fake", 0);
    assert.equal(r.shifted, 0);
  });
});