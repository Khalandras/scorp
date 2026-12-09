import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MatterChargeProsecutionStatus, MatterChargeStrategy } from "@khalandras/db-scorp";
import { chargesToSentenceLines } from "@/lib/matters/matter-charges";

describe("matter charge scenario lines", () => {
  it("ne garde que les charges retenues non abandonnées pour la simulation", () => {
    const lines = chargesToSentenceLines([
      {
        id: "a",
        matterId: "m",
        sortOrder: 0,
        corpusKey: "seven",
        infractionId: "inf1",
        infractionCode: "1",
        label: "Test",
        category: "Délit mineur",
        baseFine: 100,
        baseJailMinutes: 10,
        qty: 1,
        arrested: true,
        prosecutionStatus: MatterChargeProsecutionStatus.DROPPED,
        strategy: MatterChargeStrategy.PLEA,
        retained: true,
        pleaNotes: null,
        trialNotes: null,
        attachmentIds: [],
        sourceReportAnalysisId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "b",
        matterId: "m",
        sortOrder: 1,
        corpusKey: "seven",
        infractionId: "inf2",
        infractionCode: "2",
        label: "Retenu",
        category: "Délit mineur",
        baseFine: 200,
        baseJailMinutes: 20,
        qty: 1,
        arrested: true,
        prosecutionStatus: MatterChargeProsecutionStatus.MAINTAINED,
        strategy: MatterChargeStrategy.TRIAL,
        retained: true,
        pleaNotes: null,
        trialNotes: null,
        attachmentIds: [],
        sourceReportAnalysisId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.clientLineId, "b");
  });
});