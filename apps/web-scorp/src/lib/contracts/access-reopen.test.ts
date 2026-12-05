import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canReopenContract } from "@/lib/contracts/access";
import type { ClientOrgContext } from "@/lib/org/client-org-context";
import { EmployerKind, OrgRole, SiteRole } from "@khalandras/db-scorp";

const orgCtx: ClientOrgContext = {
  clientKind: "ORG_MEMBER",
  memberships: [
    {
      organizationId: "org-1",
      status: "ACTIVE",
      orgRole: OrgRole.CEO,
      grants: { "contracts:write_org": true },
    },
  ],
};

describe("canReopenContract", () => {
  it("refuse si pas FINAL", async () => {
    const ok = await canReopenContract(
      { id: "u1", siteRole: SiteRole.ASSISTANT },
      {
        ownerUserId: "u1",
        status: "DRAFT",
        employerOrganizationId: null,
        employerKind: EmployerKind.PRESET,
      },
    );
    assert.equal(ok, false);
  });

  it("autorise le staff", async () => {
    const ok = await canReopenContract(
      { id: "staff", siteRole: SiteRole.ASSISTANT },
      {
        ownerUserId: "other",
        status: "FINAL",
        employerOrganizationId: null,
        employerKind: EmployerKind.PRESET,
      },
    );
    assert.equal(ok, true);
  });

  it("autorise write_org sur contrat org", async () => {
    const ok = await canReopenContract(
      { id: "mem",
        siteRole: SiteRole.CLIENT },
      {
        ownerUserId: "other",
        status: "FINAL",
        employerOrganizationId: "org-1",
        employerKind: EmployerKind.ORGANIZATION,
      },
      orgCtx,
    );
    assert.equal(ok, true);
  });

  it("refuse owner sans grant sur contrat org", async () => {
    const ok = await canReopenContract(
      { id: "owner",
        siteRole: SiteRole.CLIENT },
      {
        ownerUserId: "owner",
        status: "FINAL",
        employerOrganizationId: "org-1",
        employerKind: EmployerKind.ORGANIZATION,
      },
      { clientKind: "INDIVIDUAL", memberships: [] },
    );
    assert.equal(ok, false);
  });
});