import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { honorairesSectionVisible } from "@/lib/honoraires/honoraires-profile-filter";

describe("honoraires profile filter", () => {
  it("masque les entreprises en profil particulier", () => {
    assert.equal(honorairesSectionVisible("C", "part"), false);
    assert.equal(honorairesSectionVisible("B", "part"), true);
  });
  it("affiche le barème commis en profil commis", () => {
    assert.equal(honorairesSectionVisible("D", "commis"), true);
    assert.equal(honorairesSectionVisible("E", "commis"), false);
  });
});