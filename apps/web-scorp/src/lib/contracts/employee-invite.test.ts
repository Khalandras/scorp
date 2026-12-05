import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  employeeInviteExpiry,
  isEmployeeInviteActive,
  mergeEmployeeFromInvite,
} from "@/lib/contracts/employee-invite";
import type { ContractPayload } from "@/lib/contracts/types";

const basePayload = {
  employee: { civility: "M.", fullName: "Ancien" },
} as ContractPayload;

describe("employee-invite", () => {
  it("merge uniquement employee", () => {
    const next = mergeEmployeeFromInvite(basePayload, {
      civility: "Mme",
      fullName: "Nouveau Nom",
      phoneRp: "555-1",
    });
    assert.equal(next.employee.fullName, "Nouveau Nom");
    assert.equal(next.employee.civility, "Mme");
  });

  it("détecte expiration invite", () => {
    const future = employeeInviteExpiry();
    assert.equal(isEmployeeInviteActive(future), true);
    assert.equal(isEmployeeInviteActive(new Date(Date.now() - 1000)), false);
  });
});