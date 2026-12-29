import { scorpAuthBaseUrl } from "@/lib/scorp-auth-base-url";
import { CEF_HINT_PARAM, type CefLoginHint } from "@/lib/portal/cef-login-hint";

/** URL login avec tablet=1 pour ne pas perdre le flux POST CEF après erreur. */
export function scorpCefLoginPageUrl(
  error?: string,
  extra?: { callbackUrl?: string; loggedOut?: boolean; hint?: CefLoginHint },
): URL {
  const url = new URL("/login/cef", scorpAuthBaseUrl());
  if (error) url.searchParams.set("error", error);
  if (extra?.callbackUrl?.startsWith("/")) {
    url.searchParams.set("callbackUrl", extra.callbackUrl);
  }
  if (extra?.loggedOut) url.searchParams.set("logged_out", "1");
  if (extra?.hint) url.searchParams.set(CEF_HINT_PARAM, extra.hint);
  return url;
}