import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  catalogForApi,
  listTemplates,
  resolveEngagementParams,
} from "@/lib/contracts/engagements/engagement-registry";

describe("engagement-registry", () => {
  it("catalogue valide et templates résolus", () => {
    const api = catalogForApi();
    assert.ok(api.templates.length >= 8);
    assert.ok(api.templates.some((t) => t.id === "enterprise_mandate"));
    assert.ok(api.packs.length >= 6);
    assert.ok(api.packs.some((p) => p.id === "pack_part_acces"));
    assert.ok(!api.packs.some((p) => p.id === "pack_corporate_shield"));
    assert.ok(!api.templates.some((t) => t.id === "humane_labs"));
    for (const t of listTemplates()) {
      const p = resolveEngagementParams(t.id, {});
      assert.ok(p.contractDate);
      assert.ok(p.cabinetLegalName);
    }
  });
});