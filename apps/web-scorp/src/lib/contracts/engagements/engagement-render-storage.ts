import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export function engagementRevisionPageRelativePath(
  engagementId: string,
  version: number,
  page: number,
): string {
  const n = Math.max(1, Math.floor(page));
  return `engagements/${engagementId}/v${version}/page-${String(n).padStart(3, "0")}.jpg`;
}

export function engagementRevisionStackedRelativePath(
  engagementId: string,
  version: number,
): string {
  return `engagements/${engagementId}/v${version}/sheet-stacked.jpg`;
}

export function portalEngagementRevisionJpegUrl(
  engagementId: string,
  version: number,
): string {
  return `/api/portal/engagements/${encodeURIComponent(engagementId)}/revisions/${version}/jpeg`;
}

/** Dernière révision (staff, session requise). */
export function portalEngagementMandatJpegUrl(engagementId: string): string {
  return `/api/portal/engagements/${encodeURIComponent(engagementId)}/mandat.jpg`;
}

/** Dernière révision mandat validé (FINAL), sans auth. */
export function publicEngagementMandatJpegUrl(engagementId: string, baseUrl?: string): string {
  return `${scorpPublicBaseUrl(baseUrl)}/api/public/engagements/${encodeURIComponent(engagementId)}/mandat.jpg`;
}

export function publicEngagementSharePageUrl(engagementId: string, baseUrl?: string): string {
  return `${scorpPublicBaseUrl(baseUrl)}/m/${encodeURIComponent(engagementId)}`;
}