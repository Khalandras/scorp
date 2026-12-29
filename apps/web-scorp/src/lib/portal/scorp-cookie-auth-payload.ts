import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { scorpSessionCookieNameCandidates } from "@/lib/scorp-auth-cookies";
import { scorpAuthSecureCookie } from "@/lib/portal/scorp-auth-secure-cookie";

function authSecret(): string | null {
  const s = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  return s?.trim() || null;
}

/** JWT Auth.js depuis les cookies (Node / RSC), sans Prisma. */
export async function cookieAuthPayloadFromRequest(
  request: Request | NextRequest,
): Promise<Record<string, unknown> | null> {
  const secret = authSecret();
  if (!secret) return null;
  const secureCookie = scorpAuthSecureCookie(request);
  const cookieNames = scorpSessionCookieNameCandidates(secureCookie);
  for (const cookieName of cookieNames) {
    const token = await getToken({
      req: request,
      secret,
      secureCookie,
      cookieName,
      salt: cookieName,
    });
    if (token && token.sub) return token as Record<string, unknown>;
  }
  return null;
}