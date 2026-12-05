import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatRegenDeliverablesMessage } from "@/lib/contracts/regen-deliverables-ui";

describe("formatRegenDeliverablesMessage", () => {
  it("signale un 403 distinct de Chromium", () => {
    const m = formatRegenDeliverablesMessage(403, { error: "forbidden" });
    assert.match(m.text, /Droits insuffisants/);
    assert.equal(m.tone, "error");
  });

  it("signale un raster 503", () => {
    const m = formatRegenDeliverablesMessage(503, { ok: false, skippedRaster: true });
    assert.match(m.text, /Chromium|poppler/);
  });

  it("partiel sans pdf", () => {
    const m = formatRegenDeliverablesMessage(200, {
      ok: true,
      sheetRasterStatus: "PARTIAL",
      pageCount: 2,
    });
    assert.equal(m.tone, "partial");
    assert.match(m.text, /PDF n’a pas/);
  });

  it("succès complet", () => {
    const m = formatRegenDeliverablesMessage(200, {
      ok: true,
      sheetRasterStatus: "READY",
      pdfUpdatedAt: "2099-01-01T00:00:00.000Z",
      pageCount: 3,
    });
    assert.equal(m.tone, "success");
    assert.match(m.text, /Livrables mis à jour/);
  });
});