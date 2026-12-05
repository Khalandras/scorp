import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export function hostedAssetPublicPath(id: string): string {
  return `/api/public/hosted/${encodeURIComponent(id)}`;
}

export function hostedAssetAbsoluteUrl(id: string, baseUrl?: string): string {
  return `${scorpPublicBaseUrl(baseUrl)}${hostedAssetPublicPath(id)}`;
}