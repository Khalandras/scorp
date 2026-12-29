import type { NextRequest } from "next/server";

/** Cookies session Auth.js sur HTTPS : préfixe __Secure (getToken doit le savoir). */
export function scorpAuthSecureCookie(request: NextRequest | Request): boolean {
  if (process.env.NODE_ENV === "production") return true;
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded?.split(",")[0]?.trim() === "https") return true;
  if ("nextUrl" in request) return request.nextUrl.protocol === "https:";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}