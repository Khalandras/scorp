import { decode } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { scorpSessionCookieName } from "@/lib/scorp-auth-cookies";
import { scorpAuthSecureCookie } from "@/lib/portal/scorp-auth-secure-cookie";

function authSecret(): string | null {
  const s = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  return s?.trim() || null;
}

/** Decode JWT porté (middleware Edge, sans Prisma). */
export async function decodeScorpSessionJwtRaw(
  raw: string,
  request: Request | NextRequest,
): Promise<Record<string, unknown> | null> {
  const secret = authSecret();
  if (!secret || !raw.trim()) return null;
  const secure = scorpAuthSecureCookie(request);
  const cookieName = scorpSessionCookieName(secure);
  try {
    const token = await decode({ token: raw.trim(), secret, salt: cookieName });
    return token as Record<string, unknown> | null;
  } catch {
    return null;
  }
}