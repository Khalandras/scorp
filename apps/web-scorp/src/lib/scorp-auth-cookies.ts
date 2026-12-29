import type { NextAuthConfig } from "next-auth";

const production = process.env.NODE_ENV === "production";

/** Navigateurs in-game (CEF FiveM) : souvent pas de cookies __Secure- ni domain=.parent */
export function scorpAuthCefCompat(): boolean {
  return process.env.SCORP_AUTH_CEF_COMPAT === "true";
}

function cookieDomain(): string | undefined {
  if (scorpAuthCefCompat()) return undefined;
  const domain = process.env.AUTH_COOKIE_DOMAIN?.trim();
  return domain || undefined;
}

export function scorpAuthCookieTag(): string {
  if (!production || scorpAuthCefCompat()) return "scorp";
  return "__Secure-scorp";
}

/** Cookies Auth.js dédiés au produit scorp. */
export function scorpAuthCookies(): NonNullable<NextAuthConfig["cookies"]> {
  const domain = cookieDomain();
  const tag = scorpAuthCookieTag();
  const shared = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: production,
    ...(domain ? { domain } : {}),
  };

  return {
    sessionToken: { name: `${tag}.session-token`, options: shared },
    callbackUrl: { name: `${tag}.callback-url`, options: shared },
    csrfToken: {
      name: production ? `${tag}.csrf-token` : "scorp.csrf-token",
      options: shared,
    },
    pkceCodeVerifier: {
      name: `${tag}.pkce.code_verifier`,
      options: { ...shared, maxAge: 60 * 15 },
    },
    state: { name: `${tag}.state`, options: shared },
    nonce: { name: `${tag}.nonce`, options: shared },
    webauthnChallenge: { name: `${tag}.webauthn-challenge`, options: shared },
  };
}

export function scorpSessionCookieName(secure: boolean): string {
  if (scorpAuthCefCompat() || !secure) return "scorp.session-token";
  return "__Secure-scorp.session-token";
}

/** Noms session à tester (middleware + auth), du plus récent au legacy. */
export function scorpSessionCookieNameCandidates(secure: boolean): string[] {
  const names = [
    scorpSessionCookieName(secure),
    secure && !scorpAuthCefCompat() ? "scorp.session-token" : null,
    secure ? "__Secure-scorp.session-token" : null,
    legacyKingstonSessionCookieName(secure),
  ];
  return [...new Set(names.filter((n): n is string => Boolean(n)))];
}

/** Session émise avant le rename (lecture seule, ~30 jours). */
export function legacyKingstonSessionCookieName(secure: boolean): string {
  return secure ? "__Secure-kingston.session-token" : "kingston.session-token";
}

/** Noms kingston à effacer à la déconnexion forcée. */
export const legacyKingstonAuthCookieNames = [
  "__Secure-kingston.session-token",
  "__Secure-kingston.callback-url",
  "__Secure-kingston.pkce.code_verifier",
  "__Secure-kingston.state",
  "__Secure-kingston.nonce",
  "__Host-kingston.csrf-token",
  "kingston.session-token",
  "kingston.callback-url",
  "kingston.pkce.code_verifier",
  "kingston.csrf-token",
] as const;

/** Noms obsolètes (préfixe seocorp), effacés à la transition. */
export const legacySeocorpAuthCookieNames = [
  "__Secure-seocorp.session-token",
  "__Secure-seocorp.callback-url",
  "__Secure-seocorp.pkce.code_verifier",
  "__Secure-seocorp.state",
  "__Secure-seocorp.nonce",
  "__Host-seocorp.csrf-token",
  "seocorp.session-token",
  "seocorp.callback-url",
  "seocorp.pkce.code_verifier",
  "seocorp.csrf-token",
] as const;