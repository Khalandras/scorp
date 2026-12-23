import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeSentence } from "@/lib/legal/seven-sentence/compute";
import { applyTier } from "@/lib/legal/seven-sentence/tiers";

describe("computeSentence Seven WL", () => {
  it("Kidnapping + aggravante fonctionnaire (référence calculateur)", () => {
    const agId = "ART208::Fonctionnaire,_élu_ou_agent_public_visé";
    const result = computeSentence([
      {
        clientLineId: "1",
        infractionId: "ART208",
        qty: 1,
        aggravantIds: [agId],
        attempt: false,
        complicity: false,
        lawyerPresent: false,
        selectedTier: "min1",
      },
    ]);
    assert.equal(result.maxFine, 17500);
    assert.equal(result.maxCustodyMinutes, 35);
    const line = result.lines[0]!;
    const min1 = applyTier(line.maxFine, line.maxCustodyMinutes, "min1");
    assert.equal(min1.fine, 3500);
    assert.equal(min1.minutes, 7);
    assert.equal(line.tierEligible, false);
    assert.equal(line.retainedFine, applyTier(line.maxFine, line.maxCustodyMinutes, "nominal").fine);
  });

  it("MIN 1/2 éligibles avec avocat dossier", () => {
    const result = computeSentence(
      [
        {
          clientLineId: "1",
          infractionId: "ART301",
          qty: 1,
          aggravantIds: [],
          attempt: false,
          complicity: false,
          lawyerPresent: false,
          selectedTier: "min1",
        },
      ],
      { globalLawyer: true },
    );
    const line = result.lines[0]!;
    assert.equal(line.tierEligible, true);
    const rawMin1 = applyTier(line.maxFine, line.maxCustodyMinutes, "min1").fine;
    assert.equal(line.retainedFine, rawMin1);
    assert.equal(result.retainedFine, Math.round(rawMin1 * 0.9));
  });

  it("réduction 10 pour cent avec avocat dossier sur palier nominal", () => {
    const without = computeSentence([
      {
        clientLineId: "1",
        infractionId: "ART301",
        qty: 1,
        aggravantIds: [],
        attempt: false,
        complicity: false,
        lawyerPresent: false,
        selectedTier: "nominal",
      },
    ]);
    const withLawyer = computeSentence(
      [
        {
          clientLineId: "1",
          infractionId: "ART301",
          qty: 1,
          aggravantIds: [],
          attempt: false,
          complicity: false,
          lawyerPresent: false,
          selectedTier: "nominal",
        },
      ],
      { globalLawyer: true },
    );
    assert.equal(withLawyer.retainedFine, Math.round(without.retainedFine * 0.9));
  });

  it("retirer une ligne diminue les totaux", () => {
    const full = computeSentence([
      {
        clientLineId: "1",
        infractionId: "ART208",
        qty: 1,
        aggravantIds: ["ART208::Fonctionnaire,_élu_ou_agent_public_visé"],
        attempt: false,
        complicity: false,
        lawyerPresent: false,
        selectedTier: "nominal",
      },
      {
        clientLineId: "2",
        infractionId: "ART305",
        qty: 1,
        aggravantIds: [],
        attempt: false,
        complicity: false,
        lawyerPresent: false,
        selectedTier: "nominal",
      },
    ]);
    const short = computeSentence([
      {
        clientLineId: "1",
        infractionId: "ART208",
        qty: 1,
        aggravantIds: ["ART208::Fonctionnaire,_élu_ou_agent_public_visé"],
        attempt: false,
        complicity: false,
        lawyerPresent: false,
        selectedTier: "nominal",
      },
    ]);
    assert.ok(short.retainedFine < full.retainedFine);
  });

  it("remise avocat sur total dossier (pas par chef)", () => {
    const line = {
      clientLineId: "a",
      infractionId: "CIRC_CONTRESENS",
      qty: 1,
      aggravantIds: [] as string[],
      attempt: false,
      complicity: false,
      lawyerPresent: false,
      selectedTier: "min1" as const,
    };
    const r = computeSentence([line, { ...line, clientLineId: "b" }], { globalLawyer: true });
    const subtotal = r.lines.reduce((acc, l) => acc + l.retainedFine, 0);
    const perLineDiscount = r.lines.reduce((acc, l) => acc + Math.round(l.retainedFine * 0.9), 0);
    assert.equal(r.retainedFine, Math.round(subtotal * 0.9));
    assert.notEqual(r.retainedFine, perLineDiscount);
  });

  it("deux chefs paliers différents = somme des retained ligne", () => {
    const r = computeSentence([
      {
        clientLineId: "a",
        infractionId: "ART208",
        qty: 1,
        aggravantIds: [],
        attempt: false,
        complicity: false,
        lawyerPresent: false,
        selectedTier: "maximal",
      },
      {
        clientLineId: "b",
        infractionId: "ART305",
        qty: 1,
        aggravantIds: [],
        attempt: false,
        complicity: false,
        lawyerPresent: false,
        selectedTier: "min2",
      },
    ]);
    const sum = r.lines.reduce((acc, l) => acc + l.retainedFine, 0);
    assert.equal(r.retainedFine, sum);
  });
});