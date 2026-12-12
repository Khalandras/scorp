import { brand } from "@/content/brand";
import { isInternalLegalActMediaOrigin } from "@/lib/legal-acts/legal-act-page-url";

function firstHeaderValue(value: string | null): string {
  return value?.split(",")[0]?.trim() ?? "";
}

/** Base URL publique (liens partagés, jamais AUTH_URL). */
export function scorpPublicBaseUrl(baseUrl?: string): string {
  const raw =
    baseUrl ??
    process.env.SCORP_PUBLIC_URL ??
    process.env.PUBLIC_SITE_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    brand.siteUrl;
  return raw.replace(/\/$/, "");
}

/** Origin pour liens renvoyés au navigateur (évite localhost:3017 derrière nginx). */
export function scorpRequestPublicBaseUrl(request: Request): string {
  const forwardedHost = firstHeaderValue(request.headers.get("x-forwarded-host"));
  const forwardedProto = firstHeaderValue(request.headers.get("x-forwarded-proto")) || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/$/, "");
  }

  const origin = new URL(request.url).origin;
  if (!isInternalLegalActMediaOrigin(origin)) {
    return origin.replace(/\/$/, "");
  }

  return scorpPublicBaseUrl();
}