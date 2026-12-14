import { HostedAssetSource, scorpDb } from "@khalandras/db-scorp";
import { hostedAssetAbsoluteUrl } from "@/lib/hosted-asset/hosted-asset-url";
import { registerHostedAssetFromStorageKey } from "@/lib/hosted-asset/register-hosted-from-storage-key";

export type DeliverableLinks = {
  printerUrl: string | null;
  publicJpegUrl: string;
};

export type SyncHostedDeliverableAliasInput = {
  storageKey: string;
  mimeType: string;
  byteSize: number;
  uploadedById: string;
  label?: string | null;
  originalName?: string | null;
  existingHostedAssetId?: string | null;
};

/** Met à jour ou crée un HostedAsset pointant vers storageKey (alias imprimante). */
export async function syncHostedDeliverableAlias(
  input: SyncHostedDeliverableAliasInput,
): Promise<{ hostedAssetId: string; printerUrl: string } | null> {
  const label = input.label?.trim().slice(0, 200) || null;
  const originalName = input.originalName?.trim().slice(0, 200) || "export.jpg";

  if (input.existingHostedAssetId) {
    await scorpDb.hostedAsset.update({
      where: { id: input.existingHostedAssetId },
      data: {
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        byteSize: input.byteSize,
        label,
        originalName,
      },
    });
    return {
      hostedAssetId: input.existingHostedAssetId,
      printerUrl: hostedAssetAbsoluteUrl(input.existingHostedAssetId),
    };
  }

  const created = await registerHostedAssetFromStorageKey({
    storageKey: input.storageKey,
    mimeType: input.mimeType,
    byteSize: input.byteSize,
    uploadedById: input.uploadedById,
    label,
    originalName,
  });
  if (!created.ok) return null;

  return {
    hostedAssetId: created.id,
    printerUrl: hostedAssetAbsoluteUrl(created.id),
  };
}

export async function resolveDeliverableLinks(input: {
  storageKey: string;
  mimeType: string;
  byteSize: number;
  uploadedById: string;
  publicJpegUrl: string;
  label?: string | null;
  originalName?: string | null;
  existingHostedAssetId?: string | null;
}): Promise<DeliverableLinks & { hostedAssetId?: string }> {
  const synced = await syncHostedDeliverableAlias({
    storageKey: input.storageKey,
    mimeType: input.mimeType,
    byteSize: input.byteSize,
    uploadedById: input.uploadedById,
    label: input.label,
    originalName: input.originalName,
    existingHostedAssetId: input.existingHostedAssetId,
  });
  return {
    publicJpegUrl: input.publicJpegUrl,
    printerUrl: synced?.printerUrl ?? input.publicJpegUrl,
    hostedAssetId: synced?.hostedAssetId,
  };
}

export function printerUrlFromHostedAssetId(hostedAssetId: string, baseUrl?: string): string {
  return hostedAssetAbsoluteUrl(hostedAssetId, baseUrl);
}