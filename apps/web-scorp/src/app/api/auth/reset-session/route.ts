import { NextResponse } from "next/server";
import {
  legacyKingstonAuthCookieNames,
  legacySeocorpAuthCookieNames,
} from "@/lib/scorp-auth-cookies";
import { brand } from "@/content/brand";

const SCORP_HOST_ONLY = [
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

/** Efface cookies Auth.js scorp + legacy + hub apex. */
export async function GET() {
  const base =
    process.env.AUTH_URL ?? process.env.PUBLIC_SITE_URL ?? brand.siteUrl;
  const res = NextResponse.redirect(new URL("/login", base.replace(/\/$/, "")));
  const secure = process.env.NODE_ENV === "production";

  for (const name of SCORP_HOST_ONLY) {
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

  return res;
}