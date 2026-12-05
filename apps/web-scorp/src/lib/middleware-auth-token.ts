import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import {
  legacyKingstonSessionCookieName,
  scorpSessionCookieName,
} from "@/lib/scorp-auth-cookies";

/** Cookies session Auth.js sur HTTPS : préfixe __Secure (getToken doit le savoir). */
export function scorpAuthSecureCookie(request: NextRequest): boolean {
  if (process.env.NODE_ENV === "production") return true;
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded?.split(",")[0]?.trim() === "https") return true;
  return request.nextUrl.protocol === "https:";
}

export async function getScorpAuthToken(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  const secureCookie = scorpAuthSecureCookie(request);
  const cookieNames = [
    scorpSessionCookieName(secureCookie),
    legacyKingstonSessionCookieName(secureCookie),
  ];
  for (const cookieName of cookieNames) {
    const token = await getToken({
      req: request,
      secret,
      secureCookie,
      cookieName,
      salt: cookieName,
    });
    if (token) return token;
  }
  return null;
}