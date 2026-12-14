import { scorpDb } from "@khalandras/db-scorp";
import { engagementRevisionStackedRelativePath } from "@/lib/contracts/engagements/engagement-render-storage";
import {
  printerUrlFromHostedAssetId,
  syncHostedDeliverableAlias,
} from "@/lib/exports/deliverable-links";
import { readScorpMedia, scorpMediaRelativeFromStorageKey } from "@/lib/storage/scorp-storage";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export function publicHostedEngagementJpegUrl(hostedAssetId: string, baseUrl?: string): string {
  return printerUrlFromHostedAssetId(hostedAssetId, baseUrl ?? scorpPublicBaseUrl());
}

/** Pointe l'alias public HostedAsset vers la dernière révision JPEG empilée. */
export async function syncEngagementHostedJpegAsset(
  engagementId: string,
  uploadedByUserId: string,
): Promise<{ hostedAssetId: string; publicUrl: string } | null> {
  const engagement = await scorpDb.clientEngagement.findUnique({
    where: { id: engagementId },
    select: { id: true, title: true, hostedAssetId: true },
  });
  if (!engagement) return null;

  const last = await scorpDb.clientEngagementRevision.findFirst({
    where: { engagementId },
    orderBy: { version: "desc" },
    select: { version: true, pdfStorageKey: true },
  });
  if (!last?.pdfStorageKey) return null;

  const relative =
    scorpMediaRelativeFromStorageKey(last.pdfStorageKey) ||
    engagementRevisionStackedRelativePath(engagementId, last.version);
  const file = await readScorpMedia(relative);
  if (!file) return null;

  const label = `${engagement.title.trim().slice(0, 160) || "Mandat"} · v${last.version}`;

  const synced = await syncHostedDeliverableAlias({
    storageKey: last.pdfStorageKey,
    mimeType: file.mimeType || "image/jpeg",
    byteSize: file.data.length,
    uploadedById: uploadedByUserId,
    label,
    originalName: "mandat.jpg",
    existingHostedAssetId: engagement.hostedAssetId,
  });
  if (!synced) return null;

  if (!engagement.hostedAssetId) {
    await scorpDb.clientEngagement.update({
      where: { id: engagementId },
      data: { hostedAssetId: synced.hostedAssetId },
    });
  }

  return {
    hostedAssetId: synced.hostedAssetId,
    publicUrl: synced.printerUrl,
  };
}