import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatMatterListBordereauLine,
  uniqueBordereauLawyerNames,
} from "@/lib/commis/matter-bordereau-summary";

describe("matter-bordereau-summary", () => {
  const a = {
    lawyerUser: { profile: { displayName: "Alan T." }, discordUsername: "alan" },
  };
  const b = {
    lawyerUser: { profile: null, discordUsername: "bob" },
  };

  it("dédoublonne les avocats", () => {
    assert.deepEqual(uniqueBordereauLawyerNames([a, a, b]), ["Alan T.", "bob"]);
  });

  it("commis sans présence", () => {
    assert.equal(formatMatterListBordereauLine(true, []), "Bordereau : à saisir");
  });

  it("hors commis", () => {
    assert.equal(formatMatterListBordereauLine(false, [a]), null);
  });

  it("affiche le cabinet et les avocats", () => {
    assert.equal(
      formatMatterListBordereauLine(true, [a, b]),
      "Bordereau : S·CORP · Alan T. · bob",
    );
  });
});