import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildWatermarkOverlayHtml,
  resolveWatermarkLabel,
  resolveWatermarkOpacity,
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

  it("borne l'opacité et ignore une valeur invalide", () => {
    assert.deepEqual([5, 45, 200, undefined, "1;color:red"].map(resolveWatermarkOpacity), [10, 45, 60, 30, 30]);
    assert.match(buildWatermarkOverlayHtml("COPIE", 45), /style="opacity:0\.45"/);
  });

  it("garde la mention brouillon tant qu'aucun texte n'est choisi", () => {
    for (const p of [{ watermarkPreset: "none" }, { watermarkPreset: "personnalise", watermarkCustomText: " " }]) {
      const params = { watermarkEnabled: true, ...p };
      assert.match(resolveWatermarkLabel(params, { isDraftPreview: true }) ?? "", /BROUILLON/);
      assert.equal(resolveWatermarkLabel(params), null);
    }
  });

  it("auto brouillon en preview si filigrane désactivé", () => {
    const label = resolveWatermarkLabel(
      { watermarkEnabled: false, watermarkPreset: "none" },
      { isDraftPreview: true },
    );
    assert.equal(label, "BROUILLON · NON CERTIFIÉ");
  });
});