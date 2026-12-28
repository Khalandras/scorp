import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateContractPayload } from "@/lib/contracts/validate";
import type { ContractPayload } from "@/lib/contracts/types";

const base: ContractPayload = {
  employer: {
    legalName: "S·CORP.",
    tradeName: "S·CORP.",
    addressBlock: "Los Santos",
    representativeName: "Maître Z. Sinclair",
    representativeTitle: "Représentant légal",
  },
  employee: { civility: "M.", fullName: "Jean Dupont", phoneRp: "555-0100" },
  contract: {
    jobTitle: "Collaborateur confirmé",
    contractDate: "2026-01-15",
    grade: "confirmed",
    internalRulesVersion: "RI-SCORP-2026.01",
  },
  pay: {
    weeklyAmount: 27000,
    weeklyMaxAmount: 27000,
    compensationModel: "FIXED",
    paymentFrequency: "hebdomadaire",
    trialEnabled: false,
  },
  firm: { signingLawyerName: "Maître Z. Sinclair" },
  sector: {
    packId: "justice_mairie_cabinet",
    labelFr: "Justice / Mairie (cabinet)",
    sectorId: "justice_mairie",
  },
  clauses: ["confidentiality_strict"],
};

describe("validateContractPayload", () => {
  it("bloque la final sans nom", () => {
    const payload = { ...base, employee: { ...base.employee, fullName: "" } };
    const errors = validateContractPayload(payload, {
      mode: "final",
      actorRole: "ASSISTANT",
      employerKind: "PRESET",
      sectorId: "justice_mairie",
      grade: "confirmed",
    });
    assert.ok(errors.some((e) => e.field === "employee.fullName"));
  });

  it("final sans IBAN salarié ni employeur (souplesse)", () => {
    const errors = validateContractPayload(base, {
      mode: "final",
      actorRole: "MANAGER",
      employerKind: "PRESET",
      sectorId: "justice_mairie",
      grade: "confirmed",
    });
    assert.equal(errors.length, 0);
  });

  it("refuse IBAN mal formé en final", () => {
    const payload: ContractPayload = {
      ...base,
      employee: { ...base.employee, ibanPersonal: "XX00" },
    };
    const errors = validateContractPayload(payload, {
      mode: "final",
      actorRole: "MANAGER",
      employerKind: "PRESET",
      sectorId: "justice_mairie",
      grade: "confirmed",
    });
    assert.ok(errors.some((e) => e.field === "employee.ibanPersonal"));
  });

  it("accepte confirmé à 27000", () => {
    const errors = validateContractPayload(base, {
      mode: "final",
      actorRole: "MANAGER",
      employerKind: "PRESET",
      sectorId: "justice_mairie",
      grade: "confirmed",
    });
    assert.equal(errors.length, 0);
  });

  it("refuse base > max en BASE_PLUS", () => {
    const payload: ContractPayload = {
      ...base,
      pay: {
        ...base.pay,
        compensationModel: "BASE_PLUS_PARTICIPATION",
        weeklyMaxAmount: 26000,
        weeklyAmount: 26000,
        weeklyBaseAmount: 30000,
        participationClauseId: "participation_standard",
      },
      sector: { packId: "enterprise_generic", labelFr: "Commerce", sectorId: "retail" },
      contract: { ...base.contract, grade: "confirme", internalRulesVersion: "RI-ENTREPRISE-2026.01" },
      clauses: ["participation_standard"],
    };
    const errors = validateContractPayload(payload, {
      mode: "final",
      actorRole: "MANAGER",
      employerKind: "ORGANIZATION",
      sectorId: "retail",
      grade: "confirme",
    });
    assert.ok(errors.some((e) => e.field === "pay.weeklyBaseAmount"));
  });

  it("signale clause participation manquante dans clauses (garde-fou)", () => {
    const payload: ContractPayload = {
      ...base,
      pay: {
        ...base.pay,
        compensationModel: "PARTICIPATION_ONLY_CAPPED",
        weeklyMaxAmount: 26000,
        weeklyAmount: 26000,
        participationClauseId: "participation_standard",
      },
      sector: { packId: "enterprise_generic", labelFr: "Commerce", sectorId: "retail" },
      contract: { ...base.contract, grade: "confirme", internalRulesVersion: "RI-ENTREPRISE-2026.01" },
      clauses: [],
    };
    const errors = validateContractPayload(payload, {
      mode: "final",
      actorRole: "MANAGER",
      employerKind: "ORGANIZATION",
      sectorId: "retail",
      grade: "confirme",
    });
    assert.ok(errors.some((e) => e.field === "clauses"));
  });

  it("autorise grade patron entreprise (services) pour un CLIENT", () => {
    const payload: ContractPayload = {
      ...base,
      pay: {
        ...base.pay,
        compensationModel: "BASE_PLUS_PARTICIPATION",
        weeklyMaxAmount: 22000,
        weeklyAmount: 22000,
        weeklyBaseAmount: 7700,
        participationClauseId: "participation_standard",
      },
      sector: { packId: "enterprise_generic", labelFr: "Services", sectorId: "services" },
      contract: {
        ...base.contract,
        grade: "patron",
        jobTitle: "Gérant",
        internalRulesVersion: "RI-ENTREPRISE-2026.01",
      },
      clauses: ["participation_standard"],
    };
    const errors = validateContractPayload(payload, {
      mode: "final",
      actorRole: "CLIENT",
      employerKind: "ORGANIZATION",
      sectorId: "services",
      grade: "patron",
    });
    assert.ok(!errors.some((e) => e.field === "contract.grade"));
  });

  it("refuse CEO cabinet pour un CLIENT", () => {
    const payload: ContractPayload = {
      ...base,
      contract: {
        ...base.contract,
        grade: "ceo",
        jobTitle: "Directeur du cabinet",
        internalRulesVersion: "RI-SCORP-2026.01",
      },
      pay: { ...base.pay, weeklyAmount: 55000, weeklyMaxAmount: 55000 },
    };
    const errors = validateContractPayload(payload, {
      mode: "final",
      actorRole: "CLIENT",
      employerKind: "PRESET",
      sectorId: "justice_mairie",
      grade: "ceo",
    });
    assert.ok(errors.some((e) => e.field === "contract.grade"));
  });

  it("accepte CEO cabinet pour un MANAGER", () => {
    const payload: ContractPayload = {
      ...base,
      contract: {
        ...base.contract,
        grade: "ceo",
        jobTitle: "Directeur du cabinet",
        internalRulesVersion: "RI-SCORP-2026.01",
      },
      pay: { ...base.pay, weeklyAmount: 55000, weeklyMaxAmount: 55000 },
    };
    const errors = validateContractPayload(payload, {
      mode: "final",
      actorRole: "MANAGER",
      employerKind: "PRESET",
      sectorId: "justice_mairie",
      grade: "ceo",
    });
    assert.ok(!errors.some((e) => e.field === "contract.grade"));
  });
});