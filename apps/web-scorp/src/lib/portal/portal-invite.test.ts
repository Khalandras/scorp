import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hashPortalInviteToken, isPortalInviteTokenFormat, newPortalInviteToken } from "@/lib/portal-invite";

describe("portal-invite", () => {
  it("génère un token au format attendu", () => {
    const t = newPortalInviteToken();
    assert.equal(isPortalInviteTokenFormat(t), true);
  });

  it("hash stable pour un même jeton", () => {
    const t = newPortalInviteToken();
    assert.equal(hashPortalInviteToken(t), hashPortalInviteToken(t));
  });
});