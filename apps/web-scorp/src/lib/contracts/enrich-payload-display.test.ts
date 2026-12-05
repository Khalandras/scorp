import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { employerDisplayNameLine } from "@/lib/contracts/enrich-payload";

describe("employerDisplayNameLine", () => {
  it("une seule ligne si trade et legal identiques", () => {
    assert.equal(employerDisplayNameLine("S·CORP.", "S·CORP."), "S·CORP.");
  });

  it("les deux noms séparés si différents", () => {
    assert.equal(employerDisplayNameLine("Acme", "Acme SA"), "Acme · Acme SA");
  });
});