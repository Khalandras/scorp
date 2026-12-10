import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isCabinetOrgGovernanceGlobal } from "@/lib/portal/org-governance-auth";
import { SiteRole } from "@khalandras/db-scorp";

describe("isCabinetOrgGovernanceGlobal", () => {
  it("MANAGER+ ou isCeo", () => {
    assert.equal(
      isCabinetOrgGovernanceGlobal({ siteRole: SiteRole.MANAGER, isCeo: false, khandralasModerator: false }),
      true,
    );
    assert.equal(
      isCabinetOrgGovernanceGlobal({ siteRole: SiteRole.ASSISTANT, isCeo: true, khandralasModerator: false }),
      true,
    );
    assert.equal(
      isCabinetOrgGovernanceGlobal({ siteRole: SiteRole.ASSISTANT, isCeo: false, khandralasModerator: false }),
      false,
    );
  });
});