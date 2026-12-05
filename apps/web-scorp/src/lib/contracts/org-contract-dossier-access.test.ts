import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canViewOrgContractDossierSync } from "@/lib/contracts/org-contract-dossier-access";
import { SiteRole } from "@khalandras/db-scorp";

describe("canViewOrgContractDossierSync", () => {
  const org = { ownerUserId: "owner-1", createdByUserId: "c-1", status: "ACTIVE" as const };

  it("autorise le staff via canCreateContractOnOrg", () => {
    assert.equal(
      canViewOrgContractDossierSync({ id: "u1", siteRole: SiteRole.ASSISTANT }, org, {}),
      true,
    );
  });

  it("autorise le patron", () => {
    assert.equal(
      canViewOrgContractDossierSync({ id: "owner-1", siteRole: SiteRole.CLIENT }, org, {}),
      true,
    );
  });

  it("autorise grants read_org", () => {
    assert.equal(
      canViewOrgContractDossierSync(
        { id: "emp-1", siteRole: SiteRole.CLIENT },
        org,
        { "contracts:read_org": true },
      ),
      true,
    );
  });
});