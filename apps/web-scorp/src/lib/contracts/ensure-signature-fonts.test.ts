import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ensureSignatureFontsOnContract } from "@/lib/contracts/ensure-signature-fonts";

describe("ensureSignatureFontsOnContract", () => {
  it("ne met pas à jour si polices déjà présentes", async () => {
    const contract = {
      id: "c1",
      payloadJson: {
        meta: { signatureFonts: { employer: "A", employee: "B" } },
        employer: { tradeName: "X" },
        employee: { fullName: "Y" },
        contract: {},
        pay: {},
        sector: {},
        clauses: [],
      },
    };
    const next = await ensureSignatureFontsOnContract(contract);
    assert.equal(next, contract);
  });
});