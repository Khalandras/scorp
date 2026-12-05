import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LEDGER_HUD_CLICK_WINDOW_MS,
  ledgerHudClickThreshold,
} from "@/components/portal/LedgerPortalHudGate";

describe("ledgerHudClickThreshold", () => {
  it("repart à 1 après la fenêtre", () => {
    const t0 = 1000;
    const tLate = t0 + LEDGER_HUD_CLICK_WINDOW_MS + 1;
    const out = ledgerHudClickThreshold(4, t0, tLate);
    assert.equal(out.count, 1);
    assert.equal(out.atMs, tLate);
  });

  it("incrémente dans la fenêtre", () => {
    const t0 = 5000;
    const out = ledgerHudClickThreshold(2, t0, t0 + 400);
    assert.equal(out.count, 3);
    assert.equal(out.atMs, t0);
  });
});