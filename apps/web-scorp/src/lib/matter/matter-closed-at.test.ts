import assert from "node:assert/strict";
import test from "node:test";
import { MatterStatus } from "@khalandras/db-scorp";
import { matterClosedAtPatchForStatusChange } from "@/lib/matter/matter-closed-at";

test("matterClosedAtPatchForStatusChange", () => {
  const t = new Date("2026-01-15T12:00:00Z");
  assert.equal(
    matterClosedAtPatchForStatusChange(MatterStatus.OPEN, MatterStatus.CLOSED, t)?.toISOString(),
    t.toISOString(),
  );
  assert.equal(
    matterClosedAtPatchForStatusChange(MatterStatus.CLOSED, MatterStatus.OPEN, t),
    null,
  );
  assert.equal(
    matterClosedAtPatchForStatusChange(MatterStatus.OPEN, MatterStatus.SUSPENDED, t),
    undefined,
  );
});