import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assignBordereauClientPseudonyms } from "@/lib/commis/bordereau-privacy";
import type { CommisBordereauRow } from "@/lib/commis/fetch-commis-bordereau";

const row = (id: string, clientRecordId: string | null, clientName: string): CommisBordereauRow => ({
  id,
  startedAt: new Date(),
  endedAt: null,
  location: "MRPD",
  unitOrAgency: null,
  agentPresent: null,
  actComparution: true,
  pleaStatus: "NO",
  trialStatus: "NO",
  lawyerName: "Z",
  clientName,
  clientRecordId,
  matterNumber: "SCORP-1",
  matterId: "m",
  matterTitle: "x",
  matterClosedAt: new Date("2026-01-07T12:00:00Z"),
  hasPending: false,
  breakdown: { comparution: 5000, plea: null, trial: null, total: 5000 },
});

describe("assignBordereauClientPseudonyms", () => {
  it("anonymise de façon stable", () => {
    const out = assignBordereauClientPseudonyms(
      [row("1", "a", "Alice"), row("2", "b", "Bob"), row("3", "a", "Alice")],
      true,
    );
    assert.equal(out[0]!.displayClientName, "P-01");
    assert.equal(out[1]!.displayClientName, "P-02");
    assert.equal(out[2]!.displayClientName, "P-01");
  });

  it("laisse les noms en contrôle", () => {
    const out = assignBordereauClientPseudonyms([row("1", "a", "Alice")], false);
    assert.equal(out[0]!.displayClientName, "Alice");
  });
});