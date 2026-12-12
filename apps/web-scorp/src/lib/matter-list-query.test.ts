import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildMatterListWhere,
  matterListOrderBy,
  matterOpenedAtRange,
  resolveMatterListSort,
} from "@/lib/matter-list-query";
import type { ClientOrgContext } from "@/lib/org/client-org-context";
import { ORG_GRANTS_CEO } from "@/lib/org/grants";
import { SiteRole } from "@khalandras/db-scorp";

const client = {
  id: "user-1",
  siteRole: SiteRole.CLIENT,
  isCeo: false,
  khandralasModerator: false,
};

const orgContext: ClientOrgContext = {
  clientKind: "ORG_MEMBER",
  memberships: [
    {
      organizationId: "org-a",
      orgRole: "CEO",
      grants: ORG_GRANTS_CEO,
      status: "ACTIVE",
    },
  ],
};

describe("buildMatterListWhere orgId", () => {
  it("ajoute organizationId en scope org", () => {
    const where = buildMatterListWhere(
      client,
      { scope: "org", orgId: "org-a" },
      orgContext,
    );
    const and = (where as { AND: unknown[] }).AND;
    assert.ok(Array.isArray(and));
    assert.ok(
      and.some(
        (c) =>
          typeof c === "object" &&
          c !== null &&
          (c as { organizationId?: string }).organizationId === "org-a",
      ),
    );
  });

  it("force orgId sur dossier structure staff", () => {
    const staff = {
      id: "staff-1",
      siteRole: SiteRole.MANAGER,
      isCeo: false,
      khandralasModerator: false,
    };
    const where = buildMatterListWhere(staff, { orgDossier: "org-rp-1" }, orgContext);
    const and = (where as { AND: unknown[] }).AND;
    assert.ok(
      and.some(
        (c) =>
          typeof c === "object" &&
          c !== null &&
          (c as { organizationId?: string }).organizationId === "org-rp-1",
      ),
    );
  });

  it("ignore orgId non autorisé", () => {
    const where = buildMatterListWhere(
      client,
      { scope: "org", orgId: "org-other" },
      orgContext,
    );
    const and = (where as { AND?: unknown[] }).AND;
    const hasOrg =
      Array.isArray(and) &&
      and.some(
        (c) =>
          typeof c === "object" &&
          c !== null &&
          (c as { organizationId?: string }).organizationId === "org-other",
      );
    assert.equal(hasOrg, false);
  });
});

describe("matter list sort and age", () => {
  it("staff par défaut ouverture desc", () => {
    assert.equal(resolveMatterListSort({}, true), "opened");
    assert.deepEqual(matterListOrderBy("opened"), [
      { factsAt: { sort: "desc", nulls: "last" } },
      { openedAt: "desc" },
    ]);
  });

  it("filtre favoris", () => {
    const staff = {
      id: "staff-1",
      siteRole: SiteRole.MANAGER,
      isCeo: false,
      khandralasModerator: false,
    };
    const where = buildMatterListWhere(staff, { fav: "1" }, undefined);
    const and = (where as { AND: unknown[] }).AND;
    assert.ok(
      and.some(
        (c) =>
          typeof c === "object" &&
          c !== null &&
          "favorites" in (c as object),
      ),
    );
  });

  it("tranche 7d", () => {
    const r = matterOpenedAtRange("7d");
    assert.ok(r?.gte);
  });
});