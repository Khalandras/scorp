import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import { stitchJpegSlicesVertically } from "@/lib/legal-acts/legal-act-raster";

async function tinyJpeg(height: number): Promise<Buffer> {
  return sharp({
    create: { width: 100, height, channels: 3, background: { r: 200, g: 0, b: 0 } },
  })
    .jpeg()
    .toBuffer();
}

describe("legal-act-raster", () => {
  it("stitchJpegSlicesVertically fusionne deux tranches", async () => {
    const a = await tinyJpeg(40);
    const b = await tinyJpeg(60);
    const out = await stitchJpegSlicesVertically([a, b]);
    const meta = await sharp(out).metadata();
    assert.ok((meta.height ?? 0) >= 90);
  });
});