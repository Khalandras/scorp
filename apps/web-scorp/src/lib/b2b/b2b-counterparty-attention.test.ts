import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isIncomingB2bForOrg } from "@/lib/b2b/b2b-counterparty-attention";

describe("isIncomingB2bForOrg", () => {
  it("DRAFT partagé côté B", () => {
    assert.equal(
      isIncomingB2bForOrg({
        orgId: "org-b",
        authorOrgId: "org-a",
        counterpartyOrgId: "org-b",
        status: "DRAFT",
        counterpartySharedAt: new Date(),
      }),
      true,
    );
  });
  it("DRAFT non partagé ignoré", () => {
    assert.equal(
      isIncomingB2bForOrg({
        orgId: "org-b",
        authorOrgId: "org-a",
        counterpartyOrgId: "org-b",
        status: "DRAFT",
        counterpartySharedAt: null,
      }),
      false,
    );
  });
});