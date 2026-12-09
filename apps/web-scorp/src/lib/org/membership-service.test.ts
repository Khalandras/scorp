import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getOrgAccessSummary, grantsForOrgRole } from "@/lib/org/grants";

describe("membership-service grants", () => {
  it("MANAGER sans finalize ni manage_members", () => {
    const g = grantsForOrgRole("MANAGER");
    assert.equal(g["contracts:finalize_org"], undefined);
    assert.equal(g["org:manage_members"], undefined);
    assert.equal(g["contracts:write_org"], true);
  });

  it("CO_OWNER a les grants pleins", () => {
    const g = grantsForOrgRole("CO_OWNER");
    assert.equal(g["org:manage_members"], true);
    assert.equal(g["contracts:finalize_org"], true);
  });

  it("getOrgAccessSummary patron titulaire", () => {
    const grants = grantsForOrgRole("CEO");
    const summary = getOrgAccessSummary({
      orgRole: "CEO",
      status: "ACTIVE",
      grants,
      userId: "u1",
      ownerUserId: "u1",
    });
    assert.equal(summary.isPatronTitulaire, true);
    assert.ok(summary.badges.includes("gouvernance_membres"));
  });

});