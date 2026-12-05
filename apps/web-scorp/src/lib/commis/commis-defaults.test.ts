import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { COMMIS_DEFAULT_LOCATION, resolveCommisPresenceLocation } from "@/lib/commis/commis-defaults";

describe("resolveCommisPresenceLocation", () => {
  it("défaut MRPD", () => {
    assert.deepEqual(resolveCommisPresenceLocation(""), {
      location: COMMIS_DEFAULT_LOCATION,
      unitOrAgency: null,
    });
  });
});