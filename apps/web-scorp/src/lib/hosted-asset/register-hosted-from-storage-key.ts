import { HostedAssetSource, scorpDb } from "@khalandras/db-scorp";
import {
  isAllowedScorpMediaRelativePath,
  scorpMediaRelativeFromStorageKey,
} from "@/lib/storage/scorp-storage";

const COMMIS_BORDEREAU_PATH =
  /^commis\/bordereau\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\/sheet\.jpg$/i;

export type RegisterHostedFromStorageKeyInput = {
  storageKey: string;
  mimeType: string;
  byteSize: number;
  uploadedById: string;
  label?: string | null;
};

export async function registerHostedAssetFromStorageKey(
  input: RegisterHostedFromStorageKeyInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const relative = scorpMediaRelativeFromStorageKey(input.storageKey);
  if (!COMMIS_BORDEREAU_PATH.test(relative) || !isAllowedScorpMediaRelativePath(relative)) {
    return { ok: false, error: "chemin_non_autorise" };
  }
  if (input.byteSize < 1) {
    return { ok: false, error: "fichier_vide" };
  }

  const row = await scorpDb.hostedAsset.create({
    data: {
      storageKey: input.storageKey,
      mimeType: input.mimeType,
      byteSize: input.byteSize,
      label: input.label?.trim().slice(0, 200) || null,
      originalName: "bordereau.jpg",
      source: HostedAssetSource.FILE,
      uploadedById: input.uploadedById,
    },
  });

  return { ok: true, id: row.id };
}