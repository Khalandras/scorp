import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PortalInviteKind } from "@khalandras/db-scorp";
import {
  cabinetCredentialsErrorForUser,
  inviteKindRequiresCabinetCredentials,
  userHasCabinetCredentials,
} from "@/lib/portal/invite-cabinet-credentials";

describe("invite-cabinet-credentials", () => {
  it("exige identifiant pour dirigeant et B2B", () => {
    assert.equal(inviteKindRequiresCabinetCredentials(PortalInviteKind.EMPLOYER_OWNER), true);
    assert.equal(inviteKindRequiresCabinetCredentials(PortalInviteKind.EMPLOYER_CO_OWNER), false);
    assert.equal(inviteKindRequiresCabinetCredentials(PortalInviteKind.ORG_B2B_SIGNER), true);
    assert.equal(inviteKindRequiresCabinetCredentials(PortalInviteKind.MATTER_CLIENT), false);
  });

  it("refuse compte sans identifiant ou sans mot de passe", () => {
    assert.equal(userHasCabinetCredentials({ loginUsername: "a.b", passwordHash: "x" }), true);
    assert.equal(userHasCabinetCredentials({ loginUsername: null, passwordHash: "x" }), false);
    assert.equal(userHasCabinetCredentials({ loginUsername: "a.b", passwordHash: null }), false);
    assert.equal(cabinetCredentialsErrorForUser({ loginUsername: null, passwordHash: null }), "credentials_required");
    assert.equal(cabinetCredentialsErrorForUser({ loginUsername: "patron", passwordHash: "hash" }), null);
  });
});