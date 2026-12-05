import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  commisPresenceLineTotal,
  commisPresenceLineBreakdown,
  commisBaremeAmounts,
} from "@/lib/commis/commis-billing";

describe("commis billing", () => {
  it("comparution seule", () => {
    assert.equal(
      commisPresenceLineTotal({
        actComparution: true,
        pleaStatus: "PENDING",
        trialStatus: "PENDING",
      }),
      commisBaremeAmounts.comparution,
    );
  });

  it("plea oui sans comparution", () => {
    assert.equal(
      commisPresenceLineTotal({
        actComparution: false,
        pleaStatus: "YES",
        trialStatus: "NO",
      }),
      commisBaremeAmounts.plea,
    );
  });

  it("pending n'ajoute pas au total", () => {
    const b = commisPresenceLineBreakdown({
      actComparution: false,
      pleaStatus: "PENDING",
      trialStatus: "YES",
    });
    assert.equal(b.plea, null);
    assert.equal(b.trial, commisBaremeAmounts.proces);
    assert.equal(b.total, commisBaremeAmounts.proces);
  });

  it("cumul comparution plea procès", () => {
    assert.equal(
      commisPresenceLineTotal({
        actComparution: true,
        pleaStatus: "YES",
        trialStatus: "YES",
      }),
      commisBaremeAmounts.comparution + commisBaremeAmounts.plea + commisBaremeAmounts.proces,
    );
  });
});