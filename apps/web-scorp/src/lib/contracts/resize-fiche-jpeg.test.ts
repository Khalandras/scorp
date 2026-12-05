import { describe, it } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { FICHE_JPEG_GAME_WIDTH_PX, resizeFicheStackForGame } from "./resize-fiche-jpeg";

describe("resizeFicheStackForGame", () => {
  it("reduit la largeur à 1200 px", async () => {
    const wide = await sharp({
      create: { width: 1600, height: 400, channels: 3, background: "#fff" },
    })
      .jpeg()
      .toBuffer();
    const out = await resizeFicheStackForGame(wide);
    const meta = await sharp(out).metadata();
    assert.equal(meta.width, FICHE_JPEG_GAME_WIDTH_PX);
  });
});