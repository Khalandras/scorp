import { engagementRevisionStackedRelativePath } from "@/lib/contracts/engagements/engagement-render-storage";
import { readScorpMedia, scorpMediaRelativeFromStorageKey } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

export type EngagementMandatMedia = {
  data: Buffer;
  mimeType: string;
  version: number;
  filename: string;
};

export async function loadLatestEngagementMandatMedia(
  engagementId: string,
): Promise<EngagementMandatMedia | null> {
  const row = await scorpDb.clientEngagement.findUnique({
    where: { id: engagementId },
    select: { id: true, templateId: true },
  });
  if (!row) return null;

  const last = await scorpDb.clientEngagementRevision.findFirst({
    where: { engagementId },
    orderBy: { version: "desc" },
    select: { version: true, pdfStorageKey: true },
  });
  if (!last?.pdfStorageKey) return null;

  const relative =
    scorpMediaRelativeFromStorageKey(last.pdfStorageKey) ||
    engagementRevisionStackedRelativePath(engagementId, last.version);
  const media = await readScorpMedia(relative);
  if (!media) return null;

  const isJpeg = relative.toLowerCase().endsWith(".jpg");
  const mimeType = isJpeg ? "image/jpeg" : media.mimeType || "image/jpeg";
  const ext = isJpeg ? "jpg" : "jpg";
  const filename = `${row.templateId}-${engagementId.slice(0, 8)}-v${last.version}.${ext}`;

  return {
    data: media.data,
    mimeType,
    version: last.version,
    filename,
  };
}