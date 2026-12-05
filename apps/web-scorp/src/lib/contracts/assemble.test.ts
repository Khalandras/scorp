import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assembleContract } from "@/lib/contracts/assemble";
import type { ContractPayload } from "@/lib/contracts/types";

const payload: ContractPayload = {
  employer: {
    legalName: "Sinclair Corporation",
    tradeName: "S·CORP.",
    addressBlock: "Los Santos, San Andreas",
    representativeName: "Maître Zachary Sinclair",
    representativeTitle: "Représentant légal",
  },
  employee: { civility: "M.", fullName: "Alex Martin", phoneRp: "555-9999" },
  contract: {
    jobTitle: "Collaborateur confirmé",
    contractDate: "2026-02-01",
    grade: "confirmed",
    internalRulesVersion: "RI-SCORP-2026.01",
  },
  pay: {
    weeklyAmount: 27000,
    paymentFrequency: "hebdomadaire",
    trialEnabled: true,
    trialWeeks: 2,
    trialWeeklyAmount: 22000,
  },
  firm: { signingLawyerName: "Maître Zachary Sinclair" },
  sector: {
    packId: "justice_mairie_cabinet",
    labelFr: "Justice / Mairie (cabinet)",
    sectorId: "justice_mairie",
  },
  clauses: ["confidentiality_strict", "vehicle"],
  meta: { labelPackId: "cabinet" },
};

describe("assembleContract", () => {
  it("n laisse pas de variables orphelines", () => {
    const { html, markdown } = assembleContract(payload);
    assert.ok(!markdown.includes("{{"));
    assert.ok(html.includes("Code juridique de l'IRS") || html.includes("Code IRS"));
    assert.ok(!html.includes("C.T.S.A."));
    assert.ok(html.includes("27"));
    assert.ok(html.includes("Alex Martin"));
  });

  it("assemble les blocs rémunération M2", () => {
    const models = [
      { compensationModel: "FIXED" as const },
      {
        compensationModel: "BASE_PLUS_PARTICIPATION" as const,
        weeklyBaseAmount: 9000,
        participationClauseId: "participation_standard",
      },
      {
        compensationModel: "PARTICIPATION_ONLY_CAPPED" as const,
        participationClauseId: "participation_standard",
      },
    ];
    for (const extra of models) {
      const p: ContractPayload = {
        ...payload,
        pay: { ...payload.pay, weeklyMaxAmount: 27000, ...extra },
        sector: { packId: "enterprise_generic", labelFr: "Restauration", sectorId: "restaurant" },
        contract: { ...payload.contract, grade: "confirme" },
        meta: { labelPackId: "enterprise" },
        clauses: ["confidentiality_strict", "participation_standard"],
      };
      const { markdown } = assembleContract(p);
      assert.ok(!markdown.includes("{{"), `orphelins pour ${extra.compensationModel}`);
    }
  });
});