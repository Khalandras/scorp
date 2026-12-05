import { SITE_HOSTS } from "@khalandras/site/hosts";

/** Base URL Auth.js / OAuth (sans slash final). */
export function scorpAuthBaseUrl(): string {
  const raw =
    process.env.AUTH_URL ??
    process.env.NEXTAUTH_URL ??
    process.env.PUBLIC_SITE_URL ??
    SITE_HOSTS.scorp.publicUrl;
  return raw.replace(/\/$/, "");
}
