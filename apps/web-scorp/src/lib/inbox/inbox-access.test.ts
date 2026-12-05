import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isInboxStaff } from "@/lib/inbox/inbox-access";
import { SiteRole } from "@khalandras/db-scorp";

describe("isInboxStaff", () => {
  it("assistant et au-dessus", () => {
    assert.equal(isInboxStaff({ id: "u", siteRole: SiteRole.CLIENT, isCeo: false, khandralasModerator: false }), false);
    assert.equal(isInboxStaff({ id: "u", siteRole: SiteRole.ASSISTANT, isCeo: false, khandralasModerator: false }), true);
    assert.equal(isInboxStaff({ id: "u", siteRole: SiteRole.MANAGER, isCeo: false, khandralasModerator: false }), true);
  });
});