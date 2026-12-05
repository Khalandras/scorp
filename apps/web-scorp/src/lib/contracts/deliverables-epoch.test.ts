import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { areDeliverablesStale, isDeliverablesFresh } from "@/lib/contracts/deliverables-epoch";

describe("areDeliverablesStale", () => {
  it("ignore les brouillons", () => {
    assert.equal(
      areDeliverablesStale({ status: "DRAFT", pdfUpdatedAt: null, sheetUpdatedAt: null }),
      false,
    );
  });

  it("marque stale si FINAL sans pdfUpdatedAt", () => {
    assert.equal(
      areDeliverablesStale({ status: "FINAL", pdfUpdatedAt: null, sheetUpdatedAt: null }),
      true,
    );
  });

  it("marque stale si pdf antérieur à l’epoch du thème", () => {
    assert.equal(
      areDeliverablesStale({
        status: "FINAL",
        pdfUpdatedAt: "2026-01-01T00:00:00.000Z",
        sheetUpdatedAt: "2099-01-01T00:00:00.000Z",
      }),
      true,
    );
  });

  it("marque stale si images antérieures à l’epoch", () => {
    assert.equal(
      areDeliverablesStale({
        status: "FINAL",
        pdfUpdatedAt: "2099-01-01T00:00:00.000Z",
        sheetUpdatedAt: "2026-01-01T00:00:00.000Z",
      }),
      true,
    );
  });

  it("considère à jour si pdf et sheet après l’epoch", () => {
    assert.equal(
      areDeliverablesStale({
        status: "FINAL",
        pdfUpdatedAt: "2099-01-01T00:00:00.000Z",
        sheetUpdatedAt: "2099-01-01T00:00:00.000Z",
      }),
      false,
    );
  });
});

describe("isDeliverablesFresh", () => {
  it("exige pdf et sheet", () => {
    assert.equal(
      isDeliverablesFresh({
        pdfUpdatedAt: "2099-01-01T00:00:00.000Z",
        sheetUpdatedAt: null,
      }),
      false,
    );
  });
});