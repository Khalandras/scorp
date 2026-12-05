import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import { renderEngagementDocument } from "@/lib/contracts/engagements/render-engagement-document";

describe("renderEngagementDocument", () => {
  it("humane contient montants et HUD", () => {
    const params = resolveEngagementParams("humane_labs", {
      amountMandatStrategique: 90_000,
      clientLegalName: "Humane Labs",
    });
    const html = renderEngagementDocument("humane_labs", params);
    assert.match(html, /Humane Labs/);
    assert.match(html, /\$90,000/);
    assert.match(html, /hud-band/);
  });

  it("générique avec module media", () => {
    const params = resolveEngagementParams("enterprise_mandate", {
      clientLegalName: "Acme Corp",
      modules: { mediaTraining: true, crisisCell: false, dojLiaison: false },
    });
    const html = renderEngagementDocument("enterprise_mandate", params);
    assert.match(html, /Acme Corp/);
    assert.match(html, /media training/i);
  });
});