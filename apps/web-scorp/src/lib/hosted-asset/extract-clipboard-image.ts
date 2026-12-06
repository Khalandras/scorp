/** MIME drag interne médiathèque (id asset). */
export const HOSTED_ASSET_DRAG_MIME = "application/x-hosted-asset-id";

function guessMimeFromName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  return "image/png";
}

/** Corrige les captures écran sans type MIME explicite. */
export function normalizeClipboardImageFile(file: File): File {
  const type = file.type?.toLowerCase() ?? "";
  if (type.startsWith("image/")) return file;
  const name = file.name?.trim() || "paste.png";
  if (file.size === 0) return file;
  const mime = guessMimeFromName(name);
  return new File([file], name.includes(".") ? name : "paste.png", { type: mime });
}

function fileLooksLikeImage(file: File): boolean {
  const type = file.type?.toLowerCase() ?? "";
  if (type.startsWith("image/")) return true;
  if (!type && file.size > 0) return true;
  return /\.(png|jpe?g|webp|gif)$/i.test(file.name ?? "");
}

export function extractImageFileFromClipboard(data: DataTransfer): File | null {
  const items = [...(data.items ?? [])];
  for (const item of items) {
    if (item.kind !== "file") continue;
    const type = item.type?.toLowerCase() ?? "";
    if (type.startsWith("image/")) {
      const f = item.getAsFile();
      if (f) return normalizeClipboardImageFile(f);
    }
  }
  for (const item of items) {
    if (item.kind !== "file") continue;
    const f = item.getAsFile();
    if (f && fileLooksLikeImage(f)) {
      const n = normalizeClipboardImageFile(f);
      if (n.type.startsWith("image/")) return n;
    }
  }
  const files = [...(data.files ?? [])];
  for (const f of files) {
    if (fileLooksLikeImage(f)) {
      const n = normalizeClipboardImageFile(f);
      if (n.type.startsWith("image/")) return n;
    }
  }
  return null;
}

export function readHostedAssetIdFromDataTransfer(data: DataTransfer): string | null {
  const raw =
    data.getData(HOSTED_ASSET_DRAG_MIME) || data.getData("text/plain")?.trim() || "";
  if (!raw || raw.length > 40 || !/^[a-z0-9]+$/i.test(raw)) return null;
  return raw;
}