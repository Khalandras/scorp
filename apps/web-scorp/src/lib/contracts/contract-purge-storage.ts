import {
  contractCertifiedPdfRelativePath,
  contractLegacyPageRelativePath,
  contractPageRelativePath,
} from "@/lib/contracts/contract-render-storage";
import { deleteScorpRelative } from "@/lib/storage/scorp-storage";

export async function purgeContractDeliverables(
  contractId: string,
  counts?: {
    sheetPageCount?: number | null;
    sheetFullPageCount?: number | null;
    sheetFichePageCount?: number | null;
  },
): Promise<void> {
  await deleteScorpRelative(contractCertifiedPdfRelativePath(contractId));
  const maxPages = Math.max(
    counts?.sheetFullPageCount ?? 0,
    counts?.sheetPageCount ?? 0,
    counts?.sheetFichePageCount ?? 0,
    24,
  );
  for (let p = 1; p <= maxPages; p += 1) {
    await deleteScorpRelative(contractLegacyPageRelativePath(contractId, p));
    await deleteScorpRelative(contractPageRelativePath(contractId, p, "full"));
    await deleteScorpRelative(contractPageRelativePath(contractId, p, "fiche"));
  }
}