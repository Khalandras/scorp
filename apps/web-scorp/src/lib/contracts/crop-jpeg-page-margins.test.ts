import { describe, it } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { cropJpegPageMargins, cropJpegPagesForStack } from "@/lib/contracts/crop-jpeg-page-margins";
import { stackJpegPagesVertical } from "@/lib/contracts/stack-jpeg-pages";

describe("cropJpegPagesForStack", () => {
  it("réduit la hauteur empilée vs pages A4 blanches", async () => {
    const stripTop = await sharp({
      create: { width: 400, height: 120, channels: 3, background: { r: 30, g: 30, b: 30 } },
    })
      .jpeg()
      .toBuffer();
    const page = await sharp({
      create: { width: 400, height: 800, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .composite([{ input: stripTop, top: 40, left: 0 }])
      .jpeg()
      .toBuffer();

    const cropped = await cropJpegPageMargins(page);
    assert.ok(cropped);
    const croppedMeta = await sharp(cropped).metadata();
    assert.ok((croppedMeta.height ?? 0) < 800);

    const stackedFull = await stackJpegPagesVertical([page, page]);
    const stackedCropped = await stackJpegPagesVertical(await cropJpegPagesForStack([page, page]));
    const fullMeta = await sharp(stackedFull).metadata();
    const cropMeta = await sharp(stackedCropped).metadata();
    assert.ok((cropMeta.height ?? 0) < (fullMeta.height ?? 0));
  });
});