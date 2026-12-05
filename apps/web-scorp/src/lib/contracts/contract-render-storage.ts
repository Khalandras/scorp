import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export type ContractDeliverableVariant = "full" | "fiche";

/** Chemins legacy (pré full/fiche). */
export function contractLegacyPageRelativePath(contractId: string, page: number): string {
  const n = Math.max(1, Math.floor(page));
  return `contracts/${contractId}/page-${String(n).padStart(3, "0")}.jpg`;
}

export function contractPageRelativePath(
  contractId: string,
  page: number,
  variant: ContractDeliverableVariant,
): string {
  const n = Math.max(1, Math.floor(page));
  return `contracts/${contractId}/${variant}/page-${String(n).padStart(3, "0")}.jpg`;
}

export function contractFicheStackedRelativePath(contractId: string): string {
  return `contracts/${contractId}/fiche/sheet-stacked.jpg`;
}

export function contractFullStackedRelativePath(contractId: string): string {
  return `contracts/${contractId}/full/sheet-stacked.jpg`;
}

export function contractCertifiedPdfRelativePath(contractId: string): string {
  return `contracts/${contractId}/certified.pdf`;
}

export function orgLogoRelativePath(orgId: string, ext: string): string {
  const safe = ext.replace(/[^a-z0-9]/gi, "").toLowerCase() || "png";
  return `orgs/${orgId}/logo.${safe}`;
}

export function orgSignatureRelativePath(orgId: string, ext: string): string {
  const safe = ext.replace(/[^a-z0-9]/gi, "").toLowerCase() || "png";
  return `orgs/${orgId}/signature.${safe}`;
}

export function publicEmployeeInviteCompleteUrl(token: string, baseUrl?: string): string {
  return `${publicContractBaseUrl(baseUrl)}/c/complete/${token}`;
}

/** @deprecated Préférer contractPageRelativePath avec variant */
export function contractSheetRelativePath(contractId: string): string {
  return contractLegacyPageRelativePath(contractId, 1);
}

export function publicContractBaseUrl(baseUrl?: string): string {
  return scorpPublicBaseUrl(baseUrl);
}

export function publicContractSharePageUrl(contractId: string, baseUrl?: string): string {
  return `${publicContractBaseUrl(baseUrl)}/c/${contractId}`;
}

export function publicContractPdfUrl(contractId: string, baseUrl?: string): string {
  return `${publicContractBaseUrl(baseUrl)}/api/public/contracts/${contractId}/pdf`;
}

export function publicContractSheetUrl(contractId: string, baseUrl?: string): string {
  return `${publicContractBaseUrl(baseUrl)}/api/public/contracts/${contractId}/sheet.jpg`;
}

export function publicContractFicheStackedUrl(contractId: string, baseUrl?: string): string {
  return `${publicContractBaseUrl(baseUrl)}/api/public/contracts/${contractId}/fiche.jpg`;
}

export function publicContractFullStackedUrl(contractId: string, baseUrl?: string): string {
  return `${publicContractBaseUrl(baseUrl)}/api/public/contracts/${contractId}/full.jpg`;
}

export function publicContractSheetPageUrl(
  contractId: string,
  page: number,
  baseUrl?: string,
  variant?: ContractDeliverableVariant,
): string {
  const v = variant ? `?variant=${variant}` : "";
  return `${publicContractBaseUrl(baseUrl)}/api/public/contracts/${contractId}/pages/${page}.jpg${v}`;
}

export function publicContractSheetPageUrls(
  contractId: string,
  pageCount: number,
  baseUrl?: string,
  variant?: ContractDeliverableVariant,
): string[] {
  const urls: string[] = [];
  for (let p = 1; p <= pageCount; p += 1) {
    urls.push(publicContractSheetPageUrl(contractId, p, baseUrl, variant));
  }
  return urls;
}

export async function resolveStoredContractPage(
  contractId: string,
  page: number,
  variant: ContractDeliverableVariant | "auto",
  read: (path: string) => Promise<{ data: Buffer; mimeType: string } | null>,
): Promise<{ data: Buffer; mimeType: string; resolvedVariant: ContractDeliverableVariant | "legacy" } | null> {
  if (variant === "fiche" || variant === "auto") {
    const fiche = await read(contractPageRelativePath(contractId, page, "fiche"));
    if (fiche) return { ...fiche, resolvedVariant: "fiche" };
  }
  if (variant === "full" || variant === "auto") {
    const full = await read(contractPageRelativePath(contractId, page, "full"));
    if (full) return { ...full, resolvedVariant: "full" };
  }
  if (variant === "auto" || variant === "full") {
    const legacy = await read(contractLegacyPageRelativePath(contractId, page));
    if (legacy) return { ...legacy, resolvedVariant: "legacy" };
  }
  return null;
}