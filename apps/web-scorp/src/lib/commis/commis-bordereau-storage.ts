import { randomUUID } from "node:crypto";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export function commisBordereauRelativePath(exportId: string): string {
  return `commis/bordereau/${exportId}/sheet.jpg`;
}

/** @deprecated Ancien chemin portail (session). Préférer publicCommisBordereauSheetPath. */
export function commisBordereauSheetApiPath(exportId: string): string {
  return `/api/portal/tools/commis-bordereau/exports/${encodeURIComponent(exportId)}/sheet.jpg`;
}

export function publicCommisBordereauSheetPath(exportId: string): string {
  return `/api/public/commis-bordereau/${encodeURIComponent(exportId)}/sheet.jpg`;
}

export function publicCommisBordereauUrl(exportId: string, baseUrl?: string): string {
  const base = scorpPublicBaseUrl(baseUrl);
  return `${base}${publicCommisBordereauSheetPath(exportId)}`;
}

export function newCommisBordereauExportId(): string {
  return randomUUID();
}