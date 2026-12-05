import sharp from "sharp";

/** Empile verticalement des JPEG (mêmes largeurs, canvas étendu). */
export async function stackJpegPagesVertical(pages: Buffer[]): Promise<Buffer> {
  if (pages.length === 0) throw new Error("stack_jpeg_empty");
  if (pages.length === 1) return pages[0]!;

  const metas = await Promise.all(pages.map((p) => sharp(p).metadata()));
  const width = Math.max(...metas.map((m) => m.width ?? 0));
  let totalHeight = 0;
  for (const m of metas) {
    totalHeight += m.height ?? 0;
  }

  const composites: { input: Buffer; top: number; left: number }[] = [];
  let top = 0;
  for (let i = 0; i < pages.length; i += 1) {
    const m = metas[i]!;
    const h = m.height ?? 0;
    const w = m.width ?? width;
    const left = Math.max(0, Math.floor((width - w) / 2));
    composites.push({ input: pages[i]!, top, left });
    top += h;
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
    .jpeg({ quality: 92 })
    .toBuffer();
}