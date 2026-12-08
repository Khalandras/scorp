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