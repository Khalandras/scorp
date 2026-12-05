import sharp from "sharp";

const MIN_CROPPED_HEIGHT_PX = 40;

/** Rogne le blanc des bords d'une page JPEG (raster A4). */
export async function cropJpegPageMargins(page: Buffer): Promise<Buffer | null> {
  try {
    const trimmed = await sharp(page).trim({ threshold: 14 }).jpeg({ quality: 92 }).toBuffer();
    const meta = await sharp(trimmed).metadata();
    const h = meta.height ?? 0;
    if (h < MIN_CROPPED_HEIGHT_PX) return null;
    return trimmed;
  } catch {
    return null;
  }
}

/** Prépare les pages pour l'empilement vertical (ignore les quasi-vides). */
export async function cropJpegPagesForStack(pages: Buffer[]): Promise<Buffer[]> {
  if (pages.length === 0) return pages;
  const cropped: Buffer[] = [];
  for (const page of pages) {
    const next = await cropJpegPageMargins(page);
    if (next) cropped.push(next);
  }
  return cropped.length > 0 ? cropped : pages;
}