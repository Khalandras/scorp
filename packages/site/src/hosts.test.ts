import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isGuildTenantRbacSettingsPath, rewriteNoxSubdomainPath } from "@khalandras/site/hosts";

describe("rewriteNoxSubdomainPath", () => {
  it("route la charte publique", () => {
    assert.equal(rewriteNoxSubdomainPath("/charte"), "/nox/charte");
  });
});

describe("isGuildTenantRbacSettingsPath", () => {
  it("detecte les chemins RBAC tenant", () => {
    assert.equal(isGuildTenantRbacSettingsPath("/settings/members"), true);
    assert.equal(isGuildTenantRbacSettingsPath("/settings/roles"), true);
    assert.equal(isGuildTenantRbacSettingsPath("/settings/connectors"), true);
    assert.equal(isGuildTenantRbacSettingsPath("/settings/members/user-1"), true);
  });

  it("ignore les autres settings", () => {
    assert.equal(isGuildTenantRbacSettingsPath("/settings"), false);
    assert.equal(isGuildTenantRbacSettingsPath("/dashboard"), false);
  });
});
