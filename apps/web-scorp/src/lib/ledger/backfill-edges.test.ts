import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  LEDGER_EDGE_BACKFILL_VERSION,
  ledgerBackfillKeys,
} from "@/lib/ledger/backfill-edges";
import { appendObservation } from "@/lib/ledger/ledger-edge-merge";

describe("backfill-edges", () => {
  it("version backfill stable", () => {
    assert.equal(typeof LEDGER_EDGE_BACKFILL_VERSION, "number");
    assert.ok(LEDGER_EDGE_BACKFILL_VERSION >= 1);
  });

  it("clés backfill uniques par source", () => {
    const k1 = ledgerBackfillKeys.vehicleOwner("veh_a");
    const k2 = ledgerBackfillKeys.vehicleOwner("veh_b");
    assert.notEqual(k1, k2);
    assert.equal(k1, "vehicle-owner:veh_a");
    assert.equal(
      ledgerBackfillKeys.groupMember("p1", "g1"),
      "group-member:p1:g1",
    );
    assert.equal(ledgerBackfillKeys.sighting("s1"), "sighting:s1");
  });

  it("appendObservation empile sans perdre l'existant", () => {
    const first = appendObservation(null, {
      note: "Vu à Vespucci",
      authorUserId: "u1",
    });
    const second = appendObservation(first, {
      note: "Recroisé nuit",
      authorUserId: "u1",
    });
    assert.equal(second.length, 2);
    assert.equal(second[0]!.note, "Vu à Vespucci");
    assert.equal(second[1]!.note, "Recroisé nuit");
  });
});