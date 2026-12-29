import type { NextResponse } from "next/server";
import { scorpSessionCookieName } from "@/lib/scorp-auth-cookies";
import { scorpAuthSecureCookie } from "@/lib/middleware-auth-token";
import type { NextRequest } from "next/server";
import { preferScorpCefLoginFlowFromRequest } from "@/lib/scorp-cef-client";
import {
  buildScorpSessionJwt,
  type BuildScorpSessionJwtOptions,
} from "@/lib/portal/scorp-session-jwt";
import {
  isScorpCefCookieContext,
  scorpSessionCookieSetOptions as buildSessionCookieOptions,
} from "@/lib/portal/scorp-cookie-options";

const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
const CEF_TABLET_MAX_AGE = 24 * 60 * 60;

export function isScorpCefSessionContext(request: Request | NextRequest): boolean {
  return preferScorpCefLoginFlowFromRequest(request);
}

export function scorpSessionSameSite(request: Request | NextRequest): "lax" | "none" {
  if (isScorpCefSessionContext(request)) return "none";
  const dest = request.headers.get("sec-fetch-dest");
  if (dest === "iframe" || dest === "embed") return "none";
  return "lax";
}

export { isScorpCefCookieContext };

export function scorpSessionCookieSetOptions(
  request: Request | NextRequest,
  maxAge = SESSION_MAX_AGE,
  forceCef?: boolean,
) {
  return buildSessionCookieOptions(request, maxAge, forceCef);
}

/** Émet le JWT session Auth.js et le pose sur la réponse (GET friendly pour CEF). */
export async function attachScorpSessionCookie(
  response: NextResponse,
  request: Request | NextRequest,
  userId: string,
  options?: BuildScorpSessionJwtOptions,
  sessionJwtOverride?: string | null,
): Promise<string | null> {
  const sessionJwt =
    sessionJwtOverride ?? (await buildScorpSessionJwt(userId, request, options));
  if (!sessionJwt) return null;

  const secure = scorpAuthSecureCookie(request as NextRequest);
  const cookieName = scorpSessionCookieName(secure);
  const maxAge = options?.cefTablet ? CEF_TABLET_MAX_AGE : SESSION_MAX_AGE;
  response.cookies.set(
    cookieName,
    sessionJwt,
    scorpSessionCookieSetOptions(request, maxAge, options?.cefTablet),
  );
  return sessionJwt;
}