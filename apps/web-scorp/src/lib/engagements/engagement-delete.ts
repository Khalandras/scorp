import { deleteScorpRelative } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

export async function deleteEngagementRecord(engagementId: string): Promise<void> {
  const revisions = await scorpDb.clientEngagementRevision.findMany({
    where: { engagementId },
    select: { pdfStorageKey: true },
  });
  for (const r of revisions) {
    if (r.pdfStorageKey) {
      await deleteScorpRelative(r.pdfStorageKey);
    }
  }
  await scorpDb.clientEngagement.delete({ where: { id: engagementId } });
}