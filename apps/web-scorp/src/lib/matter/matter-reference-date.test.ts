import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MatterOrigin } from "@khalandras/db-scorp";
import { matterReferenceDate } from "@/lib/matter/matter-reference-date";

describe("matterReferenceDate", () => {
  const opened = new Date("2026-12-02T19:00:00Z");
  const presence = new Date("2026-11-28T22:30:00Z");
  const facts = new Date("2026-12-09T01:00:00Z");

  it("commis sans factsAt prend la première présence", () => {
    const d = matterReferenceDate({
      origin: MatterOrigin.COMMIS_OFFICE,
      factsAt: null,
      openedAt: opened,
      firstCommisPresenceAt: presence,
    });
    assert.equal(d.toISOString(), presence.toISOString());
  });

  it("mandat ignore la présence", () => {
    const d = matterReferenceDate({
      origin: MatterOrigin.RETAINER,
      factsAt: null,
      openedAt: opened,
      firstCommisPresenceAt: presence,
    });
    assert.equal(d.toISOString(), opened.toISOString());
  });

  it("factsAt prime", () => {
    const d = matterReferenceDate({
      origin: MatterOrigin.COMMIS_OFFICE,
      factsAt: facts,
      openedAt: opened,
      firstCommisPresenceAt: presence,
    });
    assert.equal(d.toISOString(), facts.toISOString());
  });
});