import { publicContractBaseUrl } from "@/lib/contracts/contract-render-storage";

export function sentenceSheetRelativePath(exportId: string): string {
  const safe = exportId.replace(/[^a-zA-Z0-9-]/g, "");
  return `sentence-sheets/${safe}/sheet.jpg`;
}

export function sentenceEvaluationSheetRelativePath(evaluationId: string): string {
  const safe = evaluationId.replace(/[^a-zA-Z0-9-]/g, "");
  return `sentence-evaluations/${safe}/sheet.jpg`;
}

export function publicSentenceSheetUrl(exportId: string, baseUrl?: string): string {
  return `${publicContractBaseUrl(baseUrl)}/api/public/sentence-sheets/${encodeURIComponent(exportId)}/sheet.jpg`;
}