export const HOSTED_IMAGE_MAX_BYTES = 8 * 1024 * 1024;

export const HOSTED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function extensionForHostedMime(mimeType: string): string {
  return MIME_EXT[mimeType] ?? "bin";
}

export type HostedImageValidation =
  | { ok: true; mimeType: string; data: Buffer }
  | { ok: false; error: string };

export function validateHostedImageBuffer(
  data: Buffer,
  mimeType: string,
): HostedImageValidation {
  if (data.length === 0) {
    return { ok: false, error: "Fichier vide." };
  }
  if (data.length > HOSTED_IMAGE_MAX_BYTES) {
    return { ok: false, error: "Image trop volumineuse (max 8 Mo)." };
  }
  const mime = mimeType.toLowerCase().split(";")[0]?.trim() || "application/octet-stream";
  if (!HOSTED_IMAGE_MIME.has(mime)) {
    return { ok: false, error: "Format non accepté (jpeg, png, webp, gif)." };
  }
  return { ok: true, mimeType: mime, data };
}

export function validateHostedImageFile(file: File): HostedImageValidation | Promise<HostedImageValidation> {
  if (file.size > HOSTED_IMAGE_MAX_BYTES) {
    return { ok: false, error: "Image trop volumineuse (max 8 Mo)." };
  }
  const mime = file.type || "application/octet-stream";
  return file.arrayBuffer().then((ab) => validateHostedImageBuffer(Buffer.from(ab), mime));
}