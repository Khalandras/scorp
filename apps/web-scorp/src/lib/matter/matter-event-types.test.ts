import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { inferEventTypeFromLegacyLabel, matterEventLabel } from "@/lib/matter/matter-event-types";

describe("matter-event-types", () => {
  it("infère comparution", () => {
    assert.equal(inferEventTypeFromLegacyLabel("Comparution · MRPD"), "COMPARUTION");
  });

  it("label other custom", () => {
    assert.equal(matterEventLabel("OTHER", "Note perso"), "Note perso");
  });
});