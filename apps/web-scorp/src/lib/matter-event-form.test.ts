import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseMatterEventLabel, parseMatterEventOccurredAt } from "@/lib/matter-event-form";

describe("matter-event-form", () => {
  it("refuse un libellé vide", () => {
    assert.equal(parseMatterEventLabel("  "), null);
    assert.equal(parseMatterEventLabel("Audience"), "Audience");
  });

  it("parse une date locale", () => {
    const d = parseMatterEventOccurredAt("2026-01-15T10:00");
    assert.ok(d);
    assert.equal(d!.getFullYear(), 2026);
  });
});