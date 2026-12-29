import { NextResponse } from "next/server";
import {
  legacyKingstonAuthCookieNames,
  legacySeocorpAuthCookieNames,
  scorpAuthCefCompat,
} from "@/lib/scorp-auth-cookies";
import { scorpAuthCookieClearOptions } from "@/lib/portal/scorp-cookie-options";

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

export const SCORP_LOGGED_OUT_COOKIE = "scorp_logged_out";
const LEDGER_GATE_COOKIE = "seo_ledger_gate";

const SCORP_CLEAR_NAME_SET = new Set<string>(SCORP_HOST_ONLY);

function cookieNamesFromHeader(cookieHeader: string | null): Set<string> {
  if (!cookieHeader?.trim()) return new Set();
  const names = new Set<string>();
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    const name = (eq === -1 ? part : part.slice(0, eq)).trim();
    if (name) names.add(name);
  }
  return names;
}

/** Sans request : purge liste complète. Avec request : seulement les noms présents dans Cookie. */
function authCookieNamesToClear(request?: Request | null): string[] {
  if (!request) return [...SCORP_HOST_ONLY];
  const incoming = cookieNamesFromHeader(request.headers.get("cookie"));
  if (incoming.size === 0) return [];
  return SCORP_HOST_ONLY.filter((name) => incoming.has(name));
}

function authCookieDomain(): string | undefined {
  if (scorpAuthCefCompat()) return undefined;
  const domain = process.env.AUTH_COOKIE_DOMAIN?.trim();
  return domain || undefined;
}

function isHostOnlyCookieName(name: string): boolean {
  return name.startsWith("__Host-");
}

function clearAuthCookie(
  res: NextResponse,
  name: string,
  opts: { loggedOutFlag?: boolean; cefTablet?: boolean } | undefined,
  request?: Request | null,
) {
  const hostOnly = isHostOnlyCookieName(name);
  const domain = authCookieDomain();

  if (opts?.cefTablet) {
    res.cookies.set(name, "", scorpAuthCookieClearOptions(name, opts, request));
    if (!hostOnly && domain) {
      res.cookies.set(name, "", {
        path: "/",
        maxAge: 0,
        httpOnly: true,
        sameSite: "lax",
        secure: true,
        domain,
      });
    }
    return;
  }

  const base = scorpAuthCookieClearOptions(name, undefined, request);
  if (hostOnly || !domain) {
    res.cookies.set(name, "", base);
  } else {
    res.cookies.set(name, "", { ...base, domain });
  }
}

export function safeLogoutNextPath(raw: string | null): "/" | "/login" {
  const path = raw?.trim();
  if (path === "/" || path === "/login") return path;
  return "/";
}

const RESET_NEXT_FALLBACK = "/login/cef?logged_out=1&clean=1";

function isSafeResetNextPathname(pathname: string): boolean {
  if (pathname === "/" || pathname === "/login") return true;
  return pathname.startsWith("/login/");
}

/** Cible après reset : /, /login ou routes /login/* (cef, probe, clean, logged_out). */
export function safeResetNextDestination(raw: string | null, baseOrigin: string): string {
  if (!raw?.trim()) return RESET_NEXT_FALLBACK;
  try {
    const base = new URL(baseOrigin);
    const url = new URL(raw.trim(), baseOrigin);
    if (url.origin !== base.origin) return RESET_NEXT_FALLBACK;
    if (!isSafeResetNextPathname(url.pathname)) return RESET_NEXT_FALLBACK;
    return `${url.pathname}${url.search}`;
  } catch {
    return RESET_NEXT_FALLBACK;
  }
}

/** Efface cookies Auth.js scorp, legacy, gate ledger ; pose un flag logout court. */
export function applyScorpSessionCookieClears(
  res: NextResponse,
  opts?: { loggedOutFlag?: boolean; cefTablet?: boolean },
  request?: Request | null,
) {
  const secure = process.env.NODE_ENV === "production";
  const incoming = request ? cookieNamesFromHeader(request.headers.get("cookie")) : null;
  const purgeAll = !request;

  for (const name of authCookieNamesToClear(request)) {
    if (!SCORP_CLEAR_NAME_SET.has(name)) continue;
    clearAuthCookie(res, name, opts, request);
  }

  if (purgeAll || incoming?.has(LEDGER_GATE_COOKIE)) {
    res.cookies.set(LEDGER_GATE_COOKIE, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure,
    });
  }

  if (opts?.loggedOutFlag) {
    res.cookies.set(SCORP_LOGGED_OUT_COOKIE, "1", {
      path: "/",
      maxAge: 300,
      httpOnly: true,
      sameSite: "lax",
      secure,
    });
  }

  res.headers.set("Cache-Control", "no-store");
  return res;
}