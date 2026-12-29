import { NextResponse } from "next/server";
import { redirectAfterCefLoginPost } from "@/lib/portal/cef-login-post-redirect";
import { applyScorpSessionCookieClears } from "@/lib/portal/scorp-clear-session-cookies";

/** Redirect POST CEF avec purge cookies tablette si contexte jeu. */
export function cefLoginPostRedirect(
  url: URL | string,
  cefContext: boolean,
  status = 303,
  request?: Request | null,
): NextResponse {
  const res = redirectAfterCefLoginPost(url, status);
  if (!cefContext) return res;
  return applyScorpSessionCookieClears(res, { cefTablet: true }, request);
}