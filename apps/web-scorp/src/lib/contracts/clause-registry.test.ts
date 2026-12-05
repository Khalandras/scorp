import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeClauseParams, resolveClauseParams, validateClauseParams } from "@/lib/contracts/clause-registry";
import type { ContractPayload } from "@/lib/contracts/types";

const minimal: ContractPayload = {
  employer: {
    legalName: "Test",
    addressBlock: "LS",
    representativeName: "Rep",
    representativeTitle: "PDG",
  },
  employee: { civility: "M.", fullName: "A. Test" },
  contract: {
    jobTitle: "Employé",
    contractDate: "2026-01-01",
    grade: "confirme",
    internalRulesVersion: "RI-1",
    vehicleEnabled: true,
  },
  pay: { weeklyAmount: 1000, paymentFrequency: "hebdomadaire" },
  firm: { signingLawyerName: "Avocat" },
  sector: { packId: "enterprise_generic", labelFr: "Commerce", sectorId: "retail" },
  clauses: ["confidentiality_strict", "vehicle", "non_solicitation_clients"],
};

describe("clause-registry", () => {
  it("applique les défauts sur les clauses actives", () => {
    const n = normalizeClauseParams(minimal);
    assert.equal(n.clauseParams?.confidentiality_strict?.incidentReportHours, 24);
    assert.equal(n.clauseParams?.non_solicitation_clients?.postContractMonths, 12);
  });

  it("résout 6 mois de non-sollicitation", () => {
    const payload = normalizeClauseParams({
      ...minimal,
      clauseParams: {
        non_solicitation_clients: { postContractMonths: 6, lookbackMonths: 6, scopeNote: "" },
      },
    });
    const resolved = resolveClauseParams(payload);
    assert.equal(resolved.non_solicitation_clients.postContractMonths, 6);
  });

  it("exige la description véhicule", () => {
    const payload = normalizeClauseParams({
      ...minimal,
      clauseParams: {
        vehicle: {
          vehicleDescription: "",
          usageScope: "pro",
          maintenanceResponsibility: "salarié",
          returnDays: 7,
          fuelCardIncluded: false,
        },
      },
    });
    const errs = validateClauseParams(payload);
    assert.ok(errs.some((e) => e.clauseId === "vehicle"));
  });
});