import { randomUUID } from "node:crypto";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export function validateInboxAttachment(file: File): string | null {
  if (file.size > MAX_BYTES) return "Fichier trop volumineux (max 10 Mo).";
  if (!ALLOWED.has(file.type)) return "Type de fichier non accepté.";
  return null;
}

const EVIDENCE_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateMatterEvidenceImage(file: File): string | null {
  if (file.size > MAX_BYTES) return "Fichier trop volumineux (max 10 Mo).";
  if (!EVIDENCE_IMAGE_TYPES.has(file.type)) return "Image JPG, PNG ou WebP uniquement.";
  return null;
}

export async function storeInboxAttachment(
  threadId: string,
  file: File,
): Promise<{ storageKey: string; fileName: string; mimeType: string; sizeBytes: number }> {
  const err = validateInboxAttachment(file);
  if (err) throw new Error(err);
  const buf = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(0, 120) || "piece";
  const storageKey = `inbox/${threadId}/${randomUUID()}-${safeName}`;
  await saveScorpBinaryAtKey(storageKey, file.type, buf);
  return { storageKey, fileName: safeName, mimeType: file.type, sizeBytes: buf.length };
}