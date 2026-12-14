import { hostedAssetAbsoluteUrl } from "@/lib/hosted-asset/hosted-asset-url";
import { registerHostedAssetFromStorageKey } from "@/lib/hosted-asset/register-hosted-from-storage-key";
import { publicEngagementMandatJpegUrl } from "@/lib/contracts/engagements/engagement-render-storage";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export function publicMatterExportSheetUrl(exportId: string, baseUrl?: string): string {
  return `${scorpPublicBaseUrl(baseUrl)}/api/public/matter-exports/${encodeURIComponent(exportId)}/sheet.jpg`;
}

export function publicLegalActPageUrl(
  actId: string,
  page: number,
  revisionNumber: number,
  baseUrl?: string,
): string {
  const p = Math.max(1, Math.floor(page));
  const rev = Math.max(1, Math.floor(revisionNumber));
  return `${scorpPublicBaseUrl(baseUrl)}/api/public/legal-acts/${encodeURIComponent(actId)}/pages/${p}.jpg?rev=${rev}`;
}

export { publicEngagementMandatJpegUrl };

export async function registerPrinterHostedUrl(input: {
  storageKey: string;
  mimeType: string;
  byteSize: number;
  uploadedById: string;
  label?: string | null;
  originalName?: string | null;
}): Promise<string | null> {
  const alias = await registerHostedAssetFromStorageKey(input);
  if (!alias.ok) return null;
  return hostedAssetAbsoluteUrl(alias.id);
}