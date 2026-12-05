import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertOrgIdAllowed, resolveOrgScope } from "@/lib/matter-scope";
import type { ClientOrgContext } from "@/lib/org/client-org-context";
import { ORG_GRANTS_CEO, ORG_GRANTS_EMPLOYEE } from "@/lib/org/grants";

const ctx: ClientOrgContext = {
  clientKind: "ORG_MEMBER",
  memberships: [
    {
      organizationId: "org-1",
      orgRole: "CEO",
      grants: ORG_GRANTS_CEO,
      status: "ACTIVE",
    },
    {
      organizationId: "org-2",
      orgRole: "EMPLOYEE",
      grants: ORG_GRANTS_EMPLOYEE,
      status: "ACTIVE",
    },
  ],
};

describe("matter-scope", () => {
  it("resolveOrgScope prend orgId demandé", () => {
    const m = resolveOrgScope(ctx, "org-1");
    assert.equal(m?.organizationId, "org-1");
  });

  it("resolveOrgScope défaut première org lisible", () => {
    const m = resolveOrgScope(ctx);
    assert.equal(m?.organizationId, "org-1");
  });

  it("assertOrgIdAllowed refuse org sans grant", () => {
    assert.equal(assertOrgIdAllowed(ctx, "org-2"), false);
    assert.equal(assertOrgIdAllowed(ctx, "org-1"), true);
  });
});