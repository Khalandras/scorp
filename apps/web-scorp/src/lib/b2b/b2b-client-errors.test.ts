import test from "node:test";
import assert from "node:assert/strict";
import { b2bClientErrorMessage } from "@/lib/b2b/b2b-client-errors";

test("invalid_status a un message lisible", () => {
  const msg = b2bClientErrorMessage("invalid_status");
  assert.match(msg, /étape actuelle/i);
});

test("code inconnu renvoyé tel quel", () => {
  assert.equal(b2bClientErrorMessage("custom_code_xyz"), "custom_code_xyz");
});