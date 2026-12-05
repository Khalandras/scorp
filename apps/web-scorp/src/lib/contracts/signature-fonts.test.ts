import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickSignatureFonts } from "@/lib/contracts/signature-fonts";

describe("pickSignatureFonts", () => {
  it("stable pour un même contrat", () => {
    const a = pickSignatureFonts("ctr_test_1");
    const b = pickSignatureFonts("ctr_test_1");
    assert.deepEqual(a, b);
    assert.ok(a.employer.length > 0);
    assert.ok(a.employee.length > 0);
  });
});