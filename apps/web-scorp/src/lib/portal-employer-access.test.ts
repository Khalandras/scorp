import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hasEmployerPortalAccessFromContext } from "@/lib/portal-employer-access";
import { SiteRole } from "@khalandras/db-scorp";

describe("hasEmployerPortalAccessFromContext", () => {
  it("staff toujours true", () => {
    assert.equal(
      hasEmployerPortalAccessFromContext(
        { siteRole: SiteRole.ASSISTANT },
        { clientKind: "INDIVIDUAL", memberships: [] },
        false,
      ),
      true,
    );
  });

  it("membre avec contracts:read_org", () => {
    assert.equal(
      hasEmployerPortalAccessFromContext(
        { siteRole: SiteRole.CLIENT },
        {
          clientKind: "INDIVIDUAL",
          memberships: [
            {
              organizationId: "org1",
              orgRole: "MANAGER",
              grants: { "contracts:read_org": true },
              status: "ACTIVE",
            },
          ],
        },
        false,
      ),
      true,
    );
  });

  it("client sans org ni grant", () => {
    assert.equal(
      hasEmployerPortalAccessFromContext(
        { siteRole: SiteRole.CLIENT },
        { clientKind: "INDIVIDUAL", memberships: [] },
        false,
      ),
      false,
    );
  });
});