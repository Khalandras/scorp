import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MatterStatus } from "@khalandras/db-scorp";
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

  it("commis ouvert sans présence", () => {
    assert.equal(
      formatMatterListBordereauLine(true, [], { status: MatterStatus.OPEN, closedAt: null }),
      "Bordereau : en attente de clôture",
    );
  });

  it("hors commis", () => {
    assert.equal(formatMatterListBordereauLine(false, [a]), null);
  });

  it("affiche la semaine de clôture et les avocats", () => {
    assert.match(
      formatMatterListBordereauLine(true, [a, b], {
        status: MatterStatus.CLOSED,
        closedAt: new Date("2026-01-07T12:00:00Z"),
      }) ?? "",
      /Bordereau : .*Alan T\./,
    );
  });
});