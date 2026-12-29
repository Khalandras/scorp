import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { scorpSessionCookieNameCandidates } from "@/lib/scorp-auth-cookies";
import { scorpAuthSecureCookie } from "@/lib/portal/scorp-auth-secure-cookie";
import { decodeScorpSessionJwtRaw } from "@/lib/portal/scorp-jwt-decode-core";
import {
  carriedScorpSessRaw,
  cookieJwtHasFiniteSessionVersion,
  pickScorpAuthPayload,
} from "@/lib/portal/scorp-sess-carried";
import { verifyCefHandoffCode } from "@/lib/portal/cef-handoff-code";
import { cefHandoffRawFromRequest } from "@/lib/portal/scorp-cef-handoff-resolve";

export { scorpAuthSecureCookie } from "@/lib/portal/scorp-auth-secure-cookie";

async function decodeCarriedScorpAuthPayloadEdge(
  request: NextRequest,
): Promise<Record<string, unknown> | null> {
  const raw = carriedScorpSessRaw(request);
  if (!raw) return null;
  const payload = await decodeScorpSessionJwtRaw(raw, request);
  if (!payload?.sub) return null;
  return payload;
}

async function decodeCefHandoffPayloadEdge(
  request: NextRequest,
): Promise<Record<string, unknown> | null> {
  const handoff = cefHandoffRawFromRequest(request);
  if (!handoff) return null;
  const sub = await verifyCefHandoffCode(handoff);
  if (!sub) return null;
  return { sub, cef: true };
}

/** Auth middleware (Edge) : pas de Prisma ; sessionVersion validée côté Node. */
export async function getScorpAuthToken(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  const carriedJwt = await decodeCarriedScorpAuthPayloadEdge(request);
  const carriedHandoff = carriedJwt ? null : await decodeCefHandoffPayloadEdge(request);
  const carried = carriedJwt ?? carriedHandoff;
  const secureCookie = scorpAuthSecureCookie(request);
  const cookieNames = scorpSessionCookieNameCandidates(secureCookie);
  let cookieToken: Record<string, unknown> | null = null;
  for (const cookieName of cookieNames) {
    const token = await getToken({
      req: request,
      secret,
      secureCookie,
      cookieName,
      salt: cookieName,
    });
    if (token) {
      cookieToken = token as Record<string, unknown>;
      break;
    }
  }

  if (cookieToken && !cookieJwtHasFiniteSessionVersion(cookieToken)) {
    cookieToken = null;
  }

  return pickScorpAuthPayload(cookieToken, carried);
}