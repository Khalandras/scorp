import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canCreateContractOnOrg,
  canEditEmployerOrg,
  contractOwnerUserIdForOrg,
} from "@/lib/contracts/org-access";

const staff = { id: "staff1", siteRole: "MANAGER" as const };
const patron = { id: "patron1", siteRole: "CLIENT" as const };
const creator = { id: "creator1", siteRole: "ASSISTANT" as const };

describe("org-access", () => {
  it("contractOwnerUserIdForOrg préfère le patron", () => {
    assert.equal(
      contractOwnerUserIdForOrg({ ownerUserId: "patron1", createdByUserId: "staff1" }),
      "patron1",
    );
    assert.equal(
      contractOwnerUserIdForOrg({ ownerUserId: null, createdByUserId: "staff1" }),
      "staff1",
    );
  });

  it("canCreateContractOnOrg sans patron pour staff et créateur", () => {
    const org = { ownerUserId: null, createdByUserId: "creator1", status: "ACTIVE" as const };
    assert.equal(canCreateContractOnOrg(staff, org), true);
    assert.equal(canCreateContractOnOrg(creator, org), true);
    assert.equal(canCreateContractOnOrg(patron, org), false);
  });

  it("canEditEmployerOrg sans owner pour staff seulement", () => {
    const org = { ownerUserId: null, createdByUserId: "creator1" };
    assert.equal(canEditEmployerOrg(staff, org), true);
    assert.equal(canEditEmployerOrg(patron, org), false);
  });
});