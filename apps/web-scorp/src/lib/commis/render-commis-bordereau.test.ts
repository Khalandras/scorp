import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { renderCommisBordereauHtml } from "@/lib/commis/render-commis-bordereau";
import { assignBordereauActPseudonyms } from "@/lib/commis/bordereau-privacy";
import { aggregateCommisBordereauActs } from "@/lib/commis/aggregate-commis-bordereau";
import type { CommisBordereauRow } from "@/lib/commis/fetch-commis-bordereau";

const sampleRow: CommisBordereauRow = {
  id: "p1",
  primaryPresenceId: null,
  startedAt: new Date("2026-01-06T14:00:00Z"),
  endedAt: null,
  location: "Palais",
  unitOrAgency: "DOJ",
  agentPresent: "ADA Smith",
  actComparution: true,
  pleaStatus: "YES",
  trialStatus: "PENDING",
  lawyerName: "Maître Z.",
  clientName: "John Doe",
  clientRecordId: "cr1",
  matterNumber: "M-123",
  matterId: "m1",
  matterTitle: "Commis",
  matterClosedAt: new Date("2026-01-07T12:00:00Z"),
  hasPending: true,
  breakdown: {
    comparution: 5000,
    plea: 3000,
    trial: null,
    total: 8000,
  },
};

describe("renderCommisBordereauHtml", () => {
  it("contient ref dossier et total cabinet", () => {
    const acts = aggregateCommisBordereauActs([sampleRow]);
    const privacy = assignBordereauActPseudonyms(acts, true);
    const html = renderCommisBordereauHtml({
      weekFrom: "2026-01-05",
      weekTo: "2026-01-05",
      rows: privacy,
      anonymized: true,
    });
    assert.match(html, /M-123/);
    assert.match(html, /\$8,000/);
    assert.match(html, /Total cabinet/);
    assert.match(html, /S·CORP/);
    assert.doesNotMatch(html, /John Doe/);
    assert.match(html, /P-01/);
  });

  it("semaine vide", () => {
    const html = renderCommisBordereauHtml({
      weekFrom: "2026-01-05",
      weekTo: "2026-01-05",
      rows: [],
      anonymized: true,
    });
    assert.match(html, /Aucune présence/);
  });
});