import type { ContractTheme } from "@/lib/contracts/content-loader";
import { loadContractTheme } from "@/lib/contracts/content-loader";
import { orgLogoRelativePath, orgSignatureRelativePath } from "@/lib/contracts/contract-render-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

export type OrgThemeOverride = Partial<{
  /** Éviter paper/ink : casse le rendu blanc/noir cabinet sauf besoin exceptionnel. */
  colors: Partial<Record<string, string>>;
  brand: Partial<ContractTheme["brand"]>;
  hideCabinetHud: boolean;
}>;

function mergeThemeColors(
  base: Record<string, string>,
  override?: Partial<Record<string, string>>,
): Record<string, string> {
  if (!override) return base;
  const colors = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value !== undefined) colors[key] = value;
  }
  return colors;
}

export async function loadEmployerOrgTheme(employerOrganizationId: string | null | undefined): Promise<{
  themeOverride?: OrgThemeOverride;
  employerLogoUrl?: string;
  mergedTheme: ContractTheme;
}> {
  const base = loadContractTheme();
  if (!employerOrganizationId) {
    return { mergedTheme: base };
  }

  const org = await scorpDb.employerOrganization.findUnique({
    where: { id: employerOrganizationId },
    select: { logoStorageKey: true, contractThemeJson: true },
  });
  if (!org) return { mergedTheme: base };

  const themeOverride = (org.contractThemeJson ?? undefined) as OrgThemeOverride | undefined;
  const merged: ContractTheme = {
    ...base,
    brand: { ...base.brand, ...(themeOverride?.brand ?? {}) },
    colors: mergeThemeColors(base.colors, themeOverride?.colors),
    fonts: { ...base.fonts },
    seal: { ...base.seal },
    watermarkDraft: base.watermarkDraft,
  };

  let employerLogoUrl: string | undefined;
  if (org.logoStorageKey) {
    const file = await readScorpMedia(org.logoStorageKey);
    if (file) {
      const b64 = file.data.toString("base64");
      employerLogoUrl = `data:${file.mimeType};base64,${b64}`;
    }
  }

  return { themeOverride, employerLogoUrl, mergedTheme: merged };
}

export function mergedThemeWithOverride(base: ContractTheme, override?: OrgThemeOverride): ContractTheme {
  if (!override) return base;
  return {
    ...base,
    brand: { ...base.brand, ...(override.brand ?? {}) },
    colors: mergeThemeColors(base.colors, override.colors),
  };
}

export function orgLogoKeyFromUpload(orgId: string, mimeType: string): string {
  const ext = mimeType.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "png";
  return orgLogoRelativePath(orgId, ext);
}

export function orgSignatureKeyFromUpload(orgId: string, mimeType: string): string {
  const ext = mimeType.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "png";
  return orgSignatureRelativePath(orgId, ext);
}