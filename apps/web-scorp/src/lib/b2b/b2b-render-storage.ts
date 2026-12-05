import { publicContractBaseUrl } from "@/lib/contracts/contract-render-storage";

export function b2bPageRelativePath(agreementId: string, page: number): string {
  const n = Math.max(1, Math.floor(page));
  return `b2b/${agreementId}/full/page-${String(n).padStart(3, "0")}.jpg`;
}

export function b2bStackedRelativePath(agreementId: string): string {
  return `b2b/${agreementId}/full/sheet-stacked.jpg`;
}

export function b2bPdfRelativePath(agreementId: string): string {
  return `b2b/${agreementId}/certified.pdf`;
}

export function publicB2bSharePageUrl(agreementId: string, baseUrl?: string): string {
  return `${publicContractBaseUrl(baseUrl)}/b/${encodeURIComponent(agreementId)}`;
}

export function publicB2bSheetPageUrl(agreementId: string, page: number, baseUrl?: string): string {
  const root = publicContractBaseUrl(baseUrl);
  return `${root}/api/public/b2b/agreements/${encodeURIComponent(agreementId)}/pages/${page}.jpg`;
}

export function publicB2bFullStackedUrl(agreementId: string, baseUrl?: string): string {
  const root = publicContractBaseUrl(baseUrl);
  return `${root}/api/public/b2b/agreements/${encodeURIComponent(agreementId)}/full.jpg`;
}

export function publicB2bPdfUrl(agreementId: string, baseUrl?: string): string {
  const root = publicContractBaseUrl(baseUrl);
  return `${root}/api/public/b2b/agreements/${encodeURIComponent(agreementId)}/pdf`;
}