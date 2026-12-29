import { scorpAuthCefCompat } from "@/lib/scorp-auth-cookies";
import { scorpAuthSecureCookie } from "@/lib/middleware-auth-token";
import type { NextRequest } from "next/server";
import { preferScorpCefLoginFlowFromRequest } from "@/lib/scorp-cef-client";
import { scorpCefCookieProfile } from "@/lib/portal/scorp-cef-cookie-profile";

function cookieDomain(): string | undefined {
  if (scorpAuthCefCompat()) return undefined;
  const domain = process.env.AUTH_COOKIE_DOMAIN?.trim();
  return domain || undefined;
}

export function isScorpCefCookieContext(
  request: Request | NextRequest,
  forceCef?: boolean,
): boolean {
  return Boolean(forceCef || preferScorpCefLoginFlowFromRequest(request));
}

export function scorpSessionCookieSetOptions(
  request: Request | NextRequest,
  maxAge: number,
  forceCef?: boolean,
): {
  httpOnly?: boolean;
  secure?: boolean;
  path?: string;
  sameSite?: "lax" | "none" | "strict";
  partitioned?: boolean;
  maxAge?: number;
  domain?: string;
} {
  const secure = scorpAuthSecureCookie(request as NextRequest);
  const cef = isScorpCefCookieContext(request, forceCef);
  const domain = cookieDomain();

  if (cef) {
    if (scorpCefCookieProfile(request) === "partitioned") {
      return {
        httpOnly: false,
        secure: true,
        path: "/",
        sameSite: "none",
        partitioned: true,
        maxAge,
        ...(domain ? { domain } : {}),
      };
    }
    return {
      httpOnly: true,
      secure: true,
      path: "/",
      sameSite: "lax",
      maxAge,
    };
  }

  return {
    httpOnly: true,
    secure,
    path: "/",
    sameSite: "lax",
    maxAge,
    ...(domain ? { domain } : {}),
  };
}

export function scorpAuthCookieClearOptions(
  name: string,
  opts?: { cefTablet?: boolean },
  request?: Request | null,
): {
  httpOnly?: boolean;
  secure?: boolean;
  path?: string;
  sameSite?: "lax" | "none" | "strict";
  partitioned?: boolean;
  maxAge?: number;
  domain?: string;
} {
  const production = process.env.NODE_ENV === "production";
  const cef = Boolean(opts?.cefTablet);
  const nameSecure = name.startsWith("__Secure") || name.startsWith("__Host") || cef || production;

  if (cef) {
    if (scorpCefCookieProfile(request) === "partitioned") {
      return {
        path: "/",
        maxAge: 0,
        httpOnly: false,
        sameSite: "none",
        secure: true,
        partitioned: true,
      };
    }
    return {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    };
  }

  return {
    path: "/",
    maxAge: 0,
    httpOnly: true,
    sameSite: "lax",
    secure: nameSecure,
  };
}