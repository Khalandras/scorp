import { encode } from "next-auth/jwt";
import { scorpDb } from "@khalandras/db-scorp";
import { scorpSessionCookieName } from "@/lib/scorp-auth-cookies";
import { scorpAuthSecureCookie } from "@/lib/portal/scorp-auth-secure-cookie";
import { decodeScorpSessionJwtRaw } from "@/lib/portal/scorp-jwt-decode-core";
import type { NextRequest } from "next/server";
import {
  applyLedgerGateClaim,
  applyScorpCefTabletClaims,
  applyScorpUserToJwt,
} from "@/lib/portal/scorp-session-claims";
import { jwtSessionVersionValid } from "@/lib/portal/scorp-session-version";

const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
const CEF_TABLET_MAX_AGE = 24 * 60 * 60;

export type BuildScorpSessionJwtOptions = {
  cefTablet?: boolean;
  ledgerGate?: boolean;
};

function authSecret(): string | null {
  const s = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  return s?.trim() || null;
}

export async function buildScorpSessionJwt(
  userId: string,
  request: Request | NextRequest,
  options?: BuildScorpSessionJwtOptions,
): Promise<string | null> {
  const secret = authSecret();
  if (!secret) return null;

  const user = await scorpDb.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user || user.isBanned) return null;

  const token: Record<string, unknown> = {};
  applyScorpUserToJwt(token, user);
  if (options?.cefTablet) applyScorpCefTabletClaims(token);
  if (options?.ledgerGate) applyLedgerGateClaim(token);
  const secure = scorpAuthSecureCookie(request);
  const cookieName = scorpSessionCookieName(secure);
  const maxAge = options?.cefTablet ? CEF_TABLET_MAX_AGE : SESSION_MAX_AGE;
  return encode({
    token,
    secret,
    salt: cookieName,
    maxAge,
  });
}

export { decodeScorpSessionJwtRaw } from "@/lib/portal/scorp-jwt-decode-core";

export async function decodeScorpSessionJwt(
  raw: string,
  request: Request | NextRequest,
): Promise<Record<string, unknown> | null> {
  const token = await decodeScorpSessionJwtRaw(raw, request);
  if (!token?.sub) return null;
  const userId = String(token.sub);
  if (!(await jwtSessionVersionValid(userId, token))) return null;
  return token;
}