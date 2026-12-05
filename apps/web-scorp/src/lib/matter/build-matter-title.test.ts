import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildMatterTitle } from "@/lib/matter/build-matter-title";
import { MatterOrigin } from "@khalandras/db-scorp";

describe("buildMatterTitle", () => {
  const base = {
    type: "PENAL" as const,
    clientName: "Jean Dupont",
    procedureHint: null,
    pinLabels: [] as string[],
    reportTitle: null,
    factsAt: null,
    openedAt: new Date("2026-03-10T12:00:00Z"),
    firstPresenceAt: null,
  };

  it("commis sans chef", () => {
    const t = buildMatterTitle({
      ...base,
      origin: MatterOrigin.COMMIS_OFFICE,
      firstPresenceAt: new Date("2026-03-08T10:00:00Z"),
    });
    assert.match(t, /Commis · Jean Dupont/);
    assert.match(t, /03\/2026/);
  });

  it("pénal avec pin", () => {
    const t = buildMatterTitle({
      ...base,
      origin: MatterOrigin.RETAINER,
      pinLabels: ["Vol qualifié"],
    });
    assert.equal(t, "Vol qualifié · Jean Dupont · 10/03/2026");
  });
});