import test from "node:test";
import assert from "node:assert/strict";
import { isB2bPublicDeliverableStatus } from "@/lib/b2b/serve-b2b-deliverable";
import { publicB2bSheetPageUrl, publicB2bSharePageUrl } from "@/lib/b2b/b2b-render-storage";

test("isB2bPublicDeliverableStatus seulement ACTIVE", () => {
  assert.equal(isB2bPublicDeliverableStatus("ACTIVE"), true);
  assert.equal(isB2bPublicDeliverableStatus("DRAFT"), false);
});

test("publicB2b URLs pointent vers api public", () => {
  const id = "abc123";
  assert.match(publicB2bSheetPageUrl(id, 1), /\/api\/public\/b2b\/agreements\/abc123\/pages\/1\.jpg$/);
  assert.match(publicB2bSharePageUrl(id), /\/b\/abc123$/);
});