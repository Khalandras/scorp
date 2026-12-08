import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { shouldSkipLoginAutoRedirect } from "@/lib/login-auto-redirect";

describe("shouldSkipLoginAutoRedirect", () => {
  it("ignore session_invalid et acces_refuse", () => {
    assert.equal(shouldSkipLoginAutoRedirect("session_invalid"), true);
    assert.equal(shouldSkipLoginAutoRedirect("acces_refuse"), true);
  });

  it("ignore erreurs OAuth", () => {
    assert.equal(shouldSkipLoginAutoRedirect("OAuthCallback"), true);
    assert.equal(shouldSkipLoginAutoRedirect(undefined), false);
  });
});