import { describe, it } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { processOrgLogoUpload } from "@/lib/contracts/org-logo-process";

describe("processOrgLogoUpload", () => {
  it("retire un fond blanc uni", async () => {
    const whiteSquare = await sharp({
      create: { width: 64, height: 64, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .composite([
        {
          input: await sharp({
            create: { width: 40, height: 40, channels: 3, background: { r: 200, g: 40, b: 40 } },
          })
            .png()
            .toBuffer(),
          left: 12,
          top: 12,
        },
      ])
      .jpeg()
      .toBuffer();

    const out = await processOrgLogoUpload(whiteSquare);
    assert.equal(out.processed, true);
    assert.equal(out.mimeType, "image/png");
    const alpha = await sharp(out.data).ensureAlpha().raw().toBuffer();
    const cornerAlpha = alpha[3];
    assert.equal(cornerAlpha, 0);
  });
});