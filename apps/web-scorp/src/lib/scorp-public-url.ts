import { brand } from "@/content/brand";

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