import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { MatterExportKind, scorpDb } from "@khalandras/db-scorp";

export async function readMatterExportJpeg(matterId: string, exportId: string, kind: MatterExportKind) {
  const row = await scorpDb.matterExport.findFirst({
    where: { id: exportId, matterId, kind },
  });
  if (!row) return null;
  return readScorpMedia(row.storageKey);
}