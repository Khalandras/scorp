import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { syncParticipationClausesInPayload } from "@/lib/contracts/normalize-contract-clauses";
import type { ContractPayload } from "@/lib/contracts/types";

const basePay = {
  weeklyAmount: 20000,
  weeklyMaxAmount: 20000,
  paymentFrequency: "hebdomadaire",
  trialEnabled: false,
};

describe("syncParticipationClausesInPayload", () => {
  it("retire participation en FIXED", () => {
    const payload: ContractPayload = {
      employer: { legalName: "X", representativeName: "Y" },
      employee: { civility: "M.", fullName: "Z" },
      contract: { jobTitle: "t", grade: "confirme" },
      pay: { ...basePay, compensationModel: "FIXED", participationClauseId: "participation_standard" },
      firm: { signingLawyerName: "Avocat" },
      sector: { packId: "p", labelFr: "L", sectorId: "retail" },
      clauses: ["confidentiality_strict", "participation_standard"],
    };
    const next = syncParticipationClausesInPayload(payload);
    assert.equal(next.pay.participationClauseId, undefined);
    assert.deepEqual(next.clauses, ["confidentiality_strict"]);
  });

  it("injecte la clause participation si absente", () => {
    const payload: ContractPayload = {
      employer: { legalName: "X", representativeName: "Y" },
      employee: { civility: "M.", fullName: "Z" },
      contract: { jobTitle: "t", grade: "confirme" },
      pay: {
        ...basePay,
        compensationModel: "BASE_PLUS_PARTICIPATION",
        weeklyBaseAmount: 7000,
        participationClauseId: "participation_standard",
      },
      firm: { signingLawyerName: "Avocat" },
      sector: { packId: "p", labelFr: "L", sectorId: "retail" },
      clauses: ["confidentiality_strict"],
    };
    const next = syncParticipationClausesInPayload(payload);
    assert.ok(next.clauses?.includes("participation_standard"));
    assert.equal(next.pay.participationClauseId, "participation_standard");
  });

  it("utilise participation_restaurant pour le secteur restaurant", () => {
    const payload: ContractPayload = {
      employer: { legalName: "X", representativeName: "Y" },
      employee: { civility: "M.", fullName: "Z" },
      contract: { jobTitle: "t", grade: "confirme" },
      pay: { ...basePay, compensationModel: "PARTICIPATION_ONLY_CAPPED" },
      firm: { signingLawyerName: "Avocat" },
      sector: { packId: "p", labelFr: "L", sectorId: "restaurant" },
      clauses: [],
    };
    const next = syncParticipationClausesInPayload(payload);
    assert.equal(next.pay.participationClauseId, "participation_restaurant");
    assert.ok(next.clauses?.includes("participation_restaurant"));
  });
});