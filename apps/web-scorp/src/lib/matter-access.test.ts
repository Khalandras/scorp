import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { matterListWhere, type MatterAccessUser } from "@/lib/matter-access";
import type { ClientOrgContext } from "@/lib/org/client-org-context";
import { ORG_GRANTS_CEO, ORG_GRANTS_EMPLOYEE } from "@/lib/org/grants";
import { SiteRole } from "@khalandras/db-scorp";

const client: MatterAccessUser = {
  id: "user-client",
  siteRole: SiteRole.CLIENT,
  isCeo: false,
  khandralasModerator: false,
};

describe("matterListWhere", () => {
  it("particulier : dossiers perso uniquement", () => {
    const where = matterListWhere(client, {
      orgContext: { clientKind: "INDIVIDUAL", memberships: [] },
    });
    assert.deepEqual(where, {
      OR: [
        { clientUserId: client.id },
        { clientRecord: { linkedUserId: client.id } },
      ],
    });
  });

  it("CEO org : voit clause org si grants", () => {
    const orgContext: ClientOrgContext = {
      clientKind: "ORG_MEMBER",
      memberships: [
        {
          organizationId: "org-1",
          orgRole: "CEO",
          grants: ORG_GRANTS_CEO,
          status: "ACTIVE",
        },
      ],
    };
    const where = matterListWhere(client, { orgContext, clientScope: "org" });
    const or = (where as { OR: unknown[] }).OR;
    assert.ok(Array.isArray(or));
    assert.ok(
      or.some(
        (clause) =>
          typeof clause === "object" &&
          clause !== null &&
          (clause as { organizationId?: string }).organizationId === "org-1",
      ),
    );
  });

  it("employé : pas de liste org sans grant org", () => {
    const orgContext: ClientOrgContext = {
      clientKind: "ORG_MEMBER",
      memberships: [
        {
          organizationId: "org-1",
          orgRole: "EMPLOYEE",
          grants: ORG_GRANTS_EMPLOYEE,
          status: "ACTIVE",
        },
      ],
    };
    const where = matterListWhere(client, { orgContext, clientScope: "org" });
    assert.deepEqual(where, { id: { in: [] } });
  });
});