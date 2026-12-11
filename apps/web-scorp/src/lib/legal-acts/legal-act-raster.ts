import sharp from "sharp";
import { htmlToContractJpegPages } from "@/lib/contracts/render-raster";

export const DISCORD_ACT_SLICE_MAX_PX = 1500;

/** Raster HTML profil discord-act en planches JPEG. */
export async function rasterProcedureActJpegPages(html: string): Promise<Buffer[] | null> {
  const raster = await htmlToContractJpegPages(html);
  if (!raster?.pages?.length) return null;

  const out: Buffer[] = [];
  for (const page of raster.pages) {
    const meta = await sharp(page).metadata();
    const h = meta.height ?? 0;
    if (h <= DISCORD_ACT_SLICE_MAX_PX) {
      out.push(
        await sharp(page)
          .resize({ width: 900, withoutEnlargement: true })
          .jpeg({ quality: 92 })
          .toBuffer(),
      );
      continue;
    }
    let top = 0;
    while (top < h) {
      const height = Math.min(DISCORD_ACT_SLICE_MAX_PX, h - top);
      out.push(
        await sharp(page)
          .extract({ left: 0, top, width: meta.width ?? 900, height })
          .resize({ width: 900, withoutEnlargement: true })
          .jpeg({ quality: 92 })
          .toBuffer(),
      );
      top += height;
    }
  }
  return out;
}