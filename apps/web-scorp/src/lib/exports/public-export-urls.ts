import { syncHostedDeliverableAlias } from "@/lib/exports/deliverable-links";
import { publicEngagementMandatJpegUrl } from "@/lib/contracts/engagements/engagement-render-storage";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export type { DeliverableLinks } from "@/lib/exports/deliverable-links";
export { resolveDeliverableLinks, syncHostedDeliverableAlias } from "@/lib/exports/deliverable-links";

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
  const synced = await syncHostedDeliverableAlias({
    ...input,
    existingHostedAssetId: null,
  });
  return synced?.printerUrl ?? null;
}