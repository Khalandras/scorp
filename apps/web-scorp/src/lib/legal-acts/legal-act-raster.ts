import sharp from "sharp";
import { htmlToDiscordActScreenshotBuffers } from "@/lib/legal-acts/legal-act-raster-playwright";

export const DISCORD_ACT_SLICE_MAX_PX = 14_000;
export const DISCORD_ACT_OUTPUT_WIDTH = 900;

/** Recolle des tranches JPEG verticalement en une seule image. */
export async function stitchJpegSlicesVertically(slices: Buffer[]): Promise<Buffer> {
  if (slices.length === 0) throw new Error("stitch_empty");
  if (slices.length === 1) return slices[0]!;

  const metas = await Promise.all(slices.map((s) => sharp(s).metadata()));
  const width = Math.max(...metas.map((m) => m.width ?? DISCORD_ACT_OUTPUT_WIDTH));
  const totalHeight = metas.reduce((sum, m) => sum + (m.height ?? 0), 0);

  const composites: { input: Buffer; top: number; left: number }[] = [];
  let top = 0;
  for (let i = 0; i < slices.length; i += 1) {
    composites.push({ input: slices[i]!, top, left: 0 });
    top += metas[i]!.height ?? 0;
  }

  return sharp({
    create: {
      width,
      height: totalHeight,
      channels: 3,
      background: { r: 255, g: 255, b: 255 },
    },
  })
    .composite(composites)
    .resize({ width: DISCORD_ACT_OUTPUT_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toBuffer();
}

async function normalizeSlice(buf: Buffer): Promise<Buffer> {
  return sharp(buf)
    .resize({ width: DISCORD_ACT_OUTPUT_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toBuffer();
}

/** Découpe verticale si la capture dépasse la limite (évite images Playwright trop hautes). */
async function sliceTallBuffer(buf: Buffer, maxHeight: number): Promise<Buffer[]> {
  const meta = await sharp(buf).metadata();
  const h = meta.height ?? 0;
  const w = meta.width ?? DISCORD_ACT_OUTPUT_WIDTH;
  if (h <= maxHeight) return [await normalizeSlice(buf)];

  const out: Buffer[] = [];
  let top = 0;
  while (top < h) {
    const height = Math.min(maxHeight, h - top);
    out.push(
      await sharp(buf)
        .extract({ left: 0, top, width: w, height })
        .resize({ width: DISCORD_ACT_OUTPUT_WIDTH, withoutEnlargement: true })
        .jpeg({ quality: 92 })
        .toBuffer(),
    );
    top += height;
  }
  return out;
}

/** Raster HTML profil discord-act en un seul JPEG (pleine page). */
export async function rasterProcedureActJpegPages(html: string): Promise<Buffer[] | null> {
  const shot = await htmlToDiscordActScreenshotBuffers(html);
  if (!shot?.length) return null;

  const slices: Buffer[] = [];
  for (const page of shot) {
    slices.push(...(await sliceTallBuffer(page, DISCORD_ACT_SLICE_MAX_PX)));
  }

  try {
    const single = await stitchJpegSlicesVertically(slices);
    return [single];
  } catch {
    return null;
  }
}