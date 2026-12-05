import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { renderHumaneMandateHtml } from "@/lib/contracts/mandates/render-humane-mandate";
import { resolveHumaneMandateParams } from "@/lib/contracts/mandates/humane-mandate-params";

describe("renderHumaneMandateHtml", () => {
  it("contient parties et montants négociés", () => {
    const params = resolveHumaneMandateParams({
      clientRepresentativeName: "Dr Carambar",
      cabinetRepresentativeName: "Zachary Sinclair",
      amountMandatStrategique: 99_000,
      contractDate: "2026-11-28",
    });
    const html = renderHumaneMandateHtml(params);
    assert.match(html, /Humane Labs/);
    assert.match(html, /Dr Carambar/);
    assert.match(html, /Zachary Sinclair/);
    assert.match(html, /\$99,000/);
    assert.match(html, /signature-script/);
  });
});