import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildWatermarkOverlayHtml,
  resolveWatermarkLabel,
} from "@/lib/legal-acts/legal-act-watermark";

describe("legal-act-watermark", () => {
  it("resolve preset confidentiel", () => {
    const label = resolveWatermarkLabel({
      watermarkEnabled: true,
      watermarkPreset: "confidentiel",
    });
    assert.equal(label, "CONFIDENTIEL");
  });

  it("refuse injection HTML dans filigrane personnalisé", () => {
    const html = buildWatermarkOverlayHtml('<script>alert(1)</script>');
    assert.match(html, /&lt;SCRIPT&gt;/i);
    assert.doesNotMatch(html, /<script>/);
  });

  it("auto brouillon en preview si filigrane désactivé", () => {
    const label = resolveWatermarkLabel(
      { watermarkEnabled: false, watermarkPreset: "none" },
      { isDraftPreview: true },
    );
    assert.equal(label, "BROUILLON · NON CERTIFIÉ");
  });
});