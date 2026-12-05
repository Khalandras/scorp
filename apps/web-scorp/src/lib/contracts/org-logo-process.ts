import sharp from "sharp";

const CORNER_TOLERANCE = 38;

export type OrgLogoProcessResult = {
  data: Buffer;
  mimeType: string;
  processed: boolean;
  hadTransparency: boolean;
};

function colorDistance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

async function estimateCornerBackground(
  input: Buffer,
): Promise<{ r: number; g: number; b: number } | null> {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const sample = (x: number, y: number) => {
    const i = (y * w + x) * info.channels;
    return { r: data[i]!, g: data[i + 1]!, b: data[i + 2]! };
  };
  const pts = [
    sample(0, 0),
    sample(Math.min(w - 1, 4), 0),
    sample(0, Math.min(h - 1, 4)),
    sample(Math.min(w - 1, 4), Math.min(h - 1, 4)),
  ];
  const r = Math.round(pts.reduce((s, p) => s + p.r, 0) / pts.length);
  const g = Math.round(pts.reduce((s, p) => s + p.g, 0) / pts.length);
  const b = Math.round(pts.reduce((s, p) => s + p.b, 0) / pts.length);
  return { r, g, b };
}

/** Dépose le fond uni (coins) si l’image n’a pas d’alpha utile. */
export async function processOrgLogoUpload(input: Buffer): Promise<OrgLogoProcessResult> {
  const meta = await sharp(input).metadata();
  const hadTransparency = Boolean(meta.hasAlpha);

  if (hadTransparency) {
    const trimmed = await sharp(input).png().toBuffer();
    return { data: trimmed, mimeType: "image/png", processed: false, hadTransparency: true };
  }

  const bg = await estimateCornerBackground(input);
  if (!bg) {
    return { data: input, mimeType: meta.format === "jpeg" ? "image/jpeg" : "image/png", processed: false, hadTransparency: false };
  }

  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const channels = info.channels;
  const out = Buffer.from(data);
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const i = (y * info.width + x) * channels;
      const px = { r: data[i]!, g: data[i + 1]!, b: data[i + 2]! };
      if (colorDistance(px, bg) <= CORNER_TOLERANCE) {
        out[i + 3] = 0;
      }
    }
  }

  const png = await sharp(out, {
    raw: { width: info.width, height: info.height, channels },
  })
    .png()
    .toBuffer();

  return { data: png, mimeType: "image/png", processed: true, hadTransparency: false };
}