import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { shouldSyncCommisPresenceTimelineOnPatch } from "@/lib/commis/commis-matter-timeline";

describe("shouldSyncCommisPresenceTimelineOnPatch", () => {
  it("ne synchro pas sur plea ou procès seuls", () => {
    assert.equal(
      shouldSyncCommisPresenceTimelineOnPatch({ primaryPresenceId: null }, { pleaStatus: "YES" } as never),
      false,
    );
    assert.equal(
      shouldSyncCommisPresenceTimelineOnPatch({ primaryPresenceId: null }, {
        trialStatus: "YES",
        notes: "x",
      } as never),
      false,
    );
  });

  it("synchro si startedAt ou actComparution sur acte principal", () => {
    assert.equal(
      shouldSyncCommisPresenceTimelineOnPatch({ primaryPresenceId: null }, { startedAt: "2026-01-01T10:00:00Z" }),
      true,
    );
    assert.equal(
      shouldSyncCommisPresenceTimelineOnPatch({ primaryPresenceId: null }, { actComparution: false }),
      true,
    );
  });

  it("ignore co-commis", () => {
    assert.equal(
      shouldSyncCommisPresenceTimelineOnPatch({ primaryPresenceId: "parent" }, { startedAt: "x" }),
      false,
    );
  });
});