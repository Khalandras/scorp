import type { NextResponse } from "next/server";
import {
  legacyKingstonAuthCookieNames,
  legacySeocorpAuthCookieNames,
} from "@/lib/scorp-auth-cookies";

const SCORP_AUTH_COOKIE_NAMES = [
  "__Secure-scorp.session-token",
  "__Secure-scorp.callback-url",
  "__Secure-scorp.pkce.code_verifier",
  "__Secure-scorp.state",
  "__Secure-scorp.nonce",
  "__Host-scorp.csrf-token",
  "scorp.session-token",
  "scorp.callback-url",
  "scorp.pkce.code_verifier",
  "scorp.csrf-token",
  ...legacyKingstonAuthCookieNames,
  ...legacySeocorpAuthCookieNames,
  "__Secure-authjs.session-token",
  "__Secure-authjs.callback-url",
  "__Secure-authjs.pkce.code_verifier",
  "__Host-authjs.csrf-token",
  "authjs.session-token",
  "authjs.callback-url",
  "authjs.pkce.code_verifier",
];

const APEX_DOMAIN = ".khalandras.eu";

/** Efface les cookies Auth.js scorp + legacy (host + apex). */
export function appendClearScorpAuthCookies(res: NextResponse): void {
  const secure = process.env.NODE_ENV === "production";

  for (const name of SCORP_AUTH_COOKIE_NAMES) {
    res.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure: name.startsWith("__Secure") || name.startsWith("__Host") || secure,
    });
    if (secure) {
      res.cookies.set(name, "", {
        path: "/",
        domain: APEX_DOMAIN,
        maxAge: 0,
        httpOnly: true,
        sameSite: "lax",
        secure: true,
      });
    }
  }
}