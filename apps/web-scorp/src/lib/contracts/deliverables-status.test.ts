import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeRasterStatus, preservedRasterStatusOnFailure } from "./regenerate-deliverables";

describe("computeRasterStatus", () => {
  it("READY quand fiche et complet", () => {
    assert.equal(computeRasterStatus(3, 1), "READY");
  });
  it("PARTIAL si une seule variante", () => {
    assert.equal(computeRasterStatus(2, 0), "PARTIAL");
  });
  it("FAILED si rien", () => {
    assert.equal(computeRasterStatus(0, 0, false), "FAILED");
  });
});

describe("preservedRasterStatusOnFailure", () => {
  it("garde READY si le contrat était READY", () => {
    assert.equal(preservedRasterStatusOnFailure("READY", 2, 1), "READY");
  });
  it("déduit READY si les deux counts étaient > 0", () => {
    assert.equal(preservedRasterStatusOnFailure(null, 3, 1), "READY");
  });
  it("PARTIAL si une seule variante avait des pages", () => {
    assert.equal(preservedRasterStatusOnFailure("FAILED", 2, 0), "PARTIAL");
  });
});