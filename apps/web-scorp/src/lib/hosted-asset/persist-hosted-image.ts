import { HostedAssetSource, scorpDb } from "@khalandras/db-scorp";
import {
  extensionForHostedMime,
  validateHostedImageBuffer,
  type HostedImageValidation,
} from "@/lib/hosted-asset/validate-hosted-image";
import {
  deleteScorpRelative,
  saveScorpBinaryAtKey,
  scorpMediaRelativeFromStorageKey,
} from "@/lib/storage/scorp-storage";

export type PersistHostedImageInput = {
  data: Buffer;
  mimeType: string;
  source: HostedAssetSource;
  uploadedById: string;
  label?: string | null;
  originalName?: string | null;
  folderId?: string | null;
};

async function writeHostedStorage(id: string, mimeType: string, data: Buffer): Promise<string> {
  const ext = extensionForHostedMime(mimeType);
  const relative = `hosted/${id}.${ext}`;
  return saveScorpBinaryAtKey(relative, mimeType, data);
}

export async function createHostedAsset(input: PersistHostedImageInput) {
  const validated: HostedImageValidation = validateHostedImageBuffer(input.data, input.mimeType);
  if (!validated.ok) {
    return { ok: false as const, error: validated.error };
  }

  const row = await scorpDb.hostedAsset.create({
    data: {
      storageKey: "pending",
      mimeType: validated.mimeType,
      byteSize: validated.data.length,
      label: input.label?.trim() || null,
      originalName: input.originalName?.trim().slice(0, 200) || null,
      source: input.source,
      folderId: input.folderId ?? null,
      uploadedById: input.uploadedById,
    },
  });

  try {
    const storageKey = await writeHostedStorage(row.id, validated.mimeType, validated.data);
    await scorpDb.hostedAsset.update({
      where: { id: row.id },
      data: { storageKey },
    });
    return { ok: true as const, id: row.id };
  } catch {
    await scorpDb.hostedAsset.delete({ where: { id: row.id } }).catch(() => undefined);
    return { ok: false as const, error: "Enregistrement échoué." };
  }
}

export async function deleteHostedAssetById(id: string): Promise<boolean> {
  const asset = await scorpDb.hostedAsset.findUnique({ where: { id } });
  if (!asset) return false;
  const relative = scorpMediaRelativeFromStorageKey(asset.storageKey);
  try {
    await deleteScorpRelative(relative);
  } catch {
    /* ignore */
  }
  await scorpDb.hostedAsset.delete({ where: { id } });
  return true;
}