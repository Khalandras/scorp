import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { InterOrgAgreementStatus, SiteRole } from "@khalandras/db-scorp";
import { buildB2bAgreementListWhere } from "@/lib/b2b/b2b-agreement-list-where";

const client = { id: "user-1", siteRole: SiteRole.CLIENT };
const staff = { id: "staff-1", siteRole: SiteRole.ASSISTANT };

describe("buildB2bAgreementListWhere", () => {
  it("restreint les clients sans org filter", () => {
    const where = buildB2bAgreementListWhere(client);
    assert.ok("OR" in where);
    assert.ok(!("AND" in where));
  });

  it("combine membership et organizationId avec AND", () => {
    const where = buildB2bAgreementListWhere(client, { organizationId: "org-x" });
    assert.deepEqual(where, {
      AND: [
        {
          OR: [
            { authorOrg: { OR: [{ ownerUserId: client.id }, { createdByUserId: client.id }] } },
            { counterpartyOrg: { OR: [{ ownerUserId: client.id }, { createdByUserId: client.id }] } },
          ],
        },
        { OR: [{ authorOrgId: "org-x" }, { counterpartyOrgId: "org-x" }] },
      ],
    });
  });

  it("inclut les orgs accessibles via membership co-patron", () => {
    const where = buildB2bAgreementListWhere(client, { memberOrgIds: ["org-fukaru"] });
    assert.deepEqual(where, {
      OR: [
        { authorOrg: { OR: [{ ownerUserId: client.id }, { createdByUserId: client.id }] } },
        { counterpartyOrg: { OR: [{ ownerUserId: client.id }, { createdByUserId: client.id }] } },
        { authorOrgId: { in: ["org-fukaru"] } },
        { counterpartyOrgId: { in: ["org-fukaru"] } },
      ],
    });
  });

  it("staff sans filtre org", () => {
    assert.deepEqual(buildB2bAgreementListWhere(staff), {});
  });

  it("staff avec org et statut", () => {
    assert.deepEqual(
      buildB2bAgreementListWhere(staff, {
        organizationId: "org-y",
        status: InterOrgAgreementStatus.DRAFT,
      }),
      {
        AND: [
          { OR: [{ authorOrgId: "org-y" }, { counterpartyOrgId: "org-y" }] },
          { status: InterOrgAgreementStatus.DRAFT },
        ],
      },
    );
  });
});