import { b2bPageRelativePath, b2bPdfRelativePath, b2bStackedRelativePath } from "@/lib/b2b/b2b-render-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";

export function isB2bPublicDeliverableStatus(status: string): boolean {
  return status === "ACTIVE";
}

export async function loadB2bDeliverablePage(agreementId: string, page: number) {
  let file = await readScorpMedia(b2bPageRelativePath(agreementId, page));
  if (!file && page === 1) {
    file = await readScorpMedia(b2bStackedRelativePath(agreementId));
  }
  return file;
}

export async function loadB2bDeliverableStacked(agreementId: string) {
  let file = await readScorpMedia(b2bStackedRelativePath(agreementId));
  if (!file) {
    file = await readScorpMedia(b2bPageRelativePath(agreementId, 1));
  }
  return file;
}

export async function loadB2bDeliverablePdf(agreementId: string) {
  return readScorpMedia(b2bPdfRelativePath(agreementId));
}