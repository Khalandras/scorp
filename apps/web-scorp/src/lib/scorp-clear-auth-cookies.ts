import type { NextResponse } from "next/server";

const APEX_DOMAIN = ".khalandras.eu";

/** Cookies session à effacer (JWT). Les pkce/state expirent seuls ; trop de Set-Cookie → 502 nginx. */
const SCORP_SESSION_COOKIE_NAMES = [
  "__Secure-scorp.session-token",
  "scorp.session-token",
  "__Secure-kingston.session-token",
  "kingston.session-token",
  "__Secure-seocorp.session-token",
  "seocorp.session-token",
  "__Secure-authjs.session-token",
  "authjs.session-token",
] as const;

function clearOne(res: NextResponse, name: string, domain?: string): void {
  if (name.startsWith("__Host-")) {
    return;
  }
  const secure =
    process.env.NODE_ENV === "production" ||
    name.startsWith("__Secure") ||
    name.startsWith("__Host");
  res.cookies.set(name, "", {
    path: "/",
    maxAge: 0,
    httpOnly: true,
    sameSite: "lax",
    secure,
    ...(domain ? { domain } : {}),
  });
}

/** Efface les JWT session scorp + legacy (host + apex). */
export function appendClearScorpAuthCookies(res: NextResponse): void {
  const apex = process.env.NODE_ENV === "production";

  for (const name of SCORP_SESSION_COOKIE_NAMES) {
    clearOne(res, name);
    if (apex) {
      clearOne(res, name, APEX_DOMAIN);
    }
  }
}