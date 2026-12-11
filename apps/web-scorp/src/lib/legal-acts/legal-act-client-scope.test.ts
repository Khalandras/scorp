import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertClientPatchAllowed,
  getClientEditableKeys,
  isClientContributeEnabled,
} from "@/lib/legal-acts/legal-act-client-scope";

describe("legal-act-client-scope", () => {
  it("chrono active la contribution client", () => {
    assert.equal(isClientContributeEnabled("chronologie_factuelle"), true);
    const keys = getClientEditableKeys("chronologie_factuelle");
    assert.ok(keys.includes("sequences"));
    assert.ok(keys.includes("introNote"));
    assert.ok(!keys.includes("recipientLabel"));
  });

  it("refuse une clé staff", () => {
    assert.throws(
      () =>
        assertClientPatchAllowed("chronologie_factuelle", {
          recipientLabel: "PG",
        }),
      /forbidden_key:recipientLabel/,
    );
  });

  it("urgence sans lien client", () => {
    assert.equal(isClientContributeEnabled("urgence_defense"), false);
  });
});