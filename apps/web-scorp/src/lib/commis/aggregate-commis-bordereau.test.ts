import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  aggregateCommisBordereauActs,
  commisBordereauActsCabinetTotal,
  formatBordereauLawyersColumn,
} from "@/lib/commis/aggregate-commis-bordereau";
import type { CommisBordereauRow } from "@/lib/commis/fetch-commis-bordereau";

function baseRow(overrides: Partial<CommisBordereauRow> & { id: string }): CommisBordereauRow {
  return {
    primaryPresenceId: null,
    startedAt: new Date("2026-01-06T14:00:00Z"),
    endedAt: null,
    location: "MRPD",
    unitOrAgency: null,
    agentPresent: null,
    actComparution: true,
    pleaStatus: "YES",
    trialStatus: "PENDING",
    lawyerName: "Alpha",
    clientName: "Client",
    clientRecordId: "cr1",
    matterNumber: "M-1",
    matterId: "m1",
    matterTitle: "Commis",
    matterClosedAt: new Date("2026-01-07T12:00:00Z"),
    hasPending: true,
    breakdown: { comparution: 5000, plea: 3000, trial: null, total: 8000 },
    ...overrides,
  };
}

describe("aggregateCommisBordereauActs", () => {
  it("fusionne co-commis en une ligne et un seul montant barème", () => {
    const rows: CommisBordereauRow[] = [
      baseRow({ id: "p1", lawyerName: "A" }),
      baseRow({
        id: "c1",
        primaryPresenceId: "p1",
        lawyerName: "B",
        actComparution: false,
        pleaStatus: "PENDING",
        trialStatus: "PENDING",
        breakdown: { comparution: 0, plea: null, trial: null, total: 0 },
      }),
      baseRow({
        id: "c2",
        primaryPresenceId: "p1",
        lawyerName: "C",
        actComparution: false,
        pleaStatus: "PENDING",
        trialStatus: "PENDING",
        breakdown: { comparution: 0, plea: null, trial: null, total: 0 },
      }),
    ];
    const acts = aggregateCommisBordereauActs(rows);
    assert.equal(acts.length, 1);
    assert.equal(acts[0]!.attendeeCount, 3);
    assert.equal(acts[0]!.breakdown.total, 8000);
    assert.equal(commisBordereauActsCabinetTotal(acts), 8000);
    assert.match(acts[0]!.displayLawyers, /A/);
    assert.match(acts[0]!.displayLawyers, /B/);
  });

  it("format colonne avocats avec S·CORP", () => {
    assert.equal(formatBordereauLawyersColumn(["Maître X"]), "S·CORP · Maître X");
  });

  it("recalcule le total avec un barème surchargé", () => {
    const rows: CommisBordereauRow[] = [
      baseRow({ id: "p1", actComparution: true, pleaStatus: "NO", trialStatus: "NO" }),
    ];
    const custom = { comparution: 9000, plea: 1, proces: 2 };
    const acts = aggregateCommisBordereauActs(rows, custom);
    assert.equal(acts[0]!.breakdown.total, 9000);
  });
});