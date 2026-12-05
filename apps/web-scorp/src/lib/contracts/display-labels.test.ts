import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  compensationPolicyLabelFr,
  legalFormLabelFr,
  sectorLabelFr,
} from "@/lib/contracts/display-labels";

describe("display-labels", () => {
  it("traduit secteur connu", () => {
    assert.match(sectorLabelFr("justice_mairie"), /Justice/);
  });

  it("traduit politique FIXED", () => {
    assert.equal(compensationPolicyLabelFr("FIXED"), "Salaire fixe");
  });

  it("forme juridique LTD", () => {
    assert.match(legalFormLabelFr("LTD"), /LTD/);
  });
});