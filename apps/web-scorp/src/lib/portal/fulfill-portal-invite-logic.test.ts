import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  appendWelcomeQuery,
  b2bSignerDefaultRedirect,
  b2bSignerRedirectAfterClaim,
  employerOwnerRedirectPath,
} from "@/lib/portal/fulfill-portal-invite-logic";

describe("fulfill-portal-invite-logic", () => {
  it("employerOwnerRedirectPath ajoute welcome=dirigeant", () => {
    assert.equal(
      employerOwnerRedirectPath("org-1"),
      "/portal/tools/contracts/org/org-1?welcome=dirigeant",
    );
  });

  it("appendWelcomeQuery fusionne une query existante", () => {
    assert.equal(
      b2bSignerRedirectAfterClaim("/portal/conventions/abc?tab=details"),
      "/portal/conventions/abc?tab=details&welcome=b2b",
    );
  });

  it("b2bSignerDefaultRedirect", () => {
    assert.equal(b2bSignerDefaultRedirect("agr-1"), "/portal/conventions/agr-1");
    assert.equal(b2bSignerDefaultRedirect(null), "/portal/conventions");
  });

  it("appendWelcomeQuery sur chemin sans query", () => {
    assert.equal(appendWelcomeQuery("/portal/foo", "dirigeant"), "/portal/foo?welcome=dirigeant");
  });
});