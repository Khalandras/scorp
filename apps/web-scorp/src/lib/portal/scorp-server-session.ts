import { headers } from "next/headers";
import type { Session } from "next-auth";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { SiteRole } from "@khalandras/db-scorp";
import { cookieAuthPayloadFromRequest } from "@/lib/portal/scorp-cookie-auth-payload";
import { decodeScorpSessionJwt } from "@/lib/portal/scorp-session-jwt";
import { jwtSessionVersionValid } from "@/lib/portal/scorp-session-version";
import { carriedScorpSessRaw } from "@/lib/portal/scorp-sess-resolve";
import {
  cefHandoffRawFromRequest,
  scorpSessionJwtFromCefHandoff,
} from "@/lib/portal/scorp-cef-handoff-resolve";
import {
  SCORP_CEF_SESS_HEADER,
  SCORP_CEF_SESS_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";

export function scorpCefSessHeaderName(): string {
  return SCORP_CEF_SESS_HEADER;
}

function httpsProtoRequest(): Request {
  return new Request("https://scorp.khalandras.eu/portal", {
    headers: { "x-forwarded-proto": "https" },
  });
}

export function sessionFromJwtPayload(payload: Record<string, unknown>): Session {
  const sub = String(payload.sub ?? "");
  return {
    user: {
      id: sub,
      name: (payload.name as string | null) ?? null,
      email: null,
      image: (payload.picture as string | null) ?? null,
    },
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    siteRole: (payload.siteRole as SiteRole) ?? SiteRole.VISITOR,
    ledgerAccess: Boolean(payload.ledgerAccess),
    isBanned: Boolean(payload.isBanned),
    isMod: Boolean(payload.isMod),
    displayName: (payload.displayName as string | null) ?? null,
  };
}

export async function sessionFromScorpSessJwt(raw: string | null | undefined): Promise<Session | null> {
  if (!raw?.trim()) return null;
  const payload = await decodeScorpSessionJwt(raw.trim(), httpsProtoRequest());
  if (!payload?.sub) return null;
  return sessionFromJwtPayload(payload);
}

export function readScorpSessFromFormData(formData: FormData | null | undefined): string | null {
  if (!formData) return null;
  const v = String(formData.get(SCORP_CEF_SESS_QUERY) ?? "").trim();
  return v || null;
}

async function cookieAuthSessionValid(
  request: Request | NextRequest,
  userId: string,
): Promise<boolean> {
  try {
    const payload = await cookieAuthPayloadFromRequest(request);
    if (!payload?.sub) return false;
    return jwtSessionVersionValid(userId, payload);
  } catch {
    return false;
  }
}

/** Session portail : cookie Auth.js d'abord ; JWT porté si CEF ou upgrade ledgerGate. */
export async function getScorpServerSession(
  formData?: FormData | null,
): Promise<Session | null> {
  try {
    const cookieSession = await auth();
    const h = await headers();
    const headerReq = new Request("https://scorp.khalandras.eu/portal", {
      headers: h,
    });
    const carriedRaw = carriedScorpSessRaw(headerReq, formData);

    if (carriedRaw) {
      const fromCarried = await sessionFromScorpSessJwt(carriedRaw);
      if (fromCarried?.user?.id) return fromCarried;
    }

    const handoffRaw = cefHandoffRawFromRequest(headerReq);
    if (handoffRaw) {
      const handoffJwt = await scorpSessionJwtFromCefHandoff(handoffRaw, headerReq);
      if (handoffJwt) {
        const fromHandoff = await sessionFromScorpSessJwt(handoffJwt);
        if (fromHandoff?.user?.id) return fromHandoff;
      }
    }

    if (cookieSession?.user?.id) {
      const cookieOk = await cookieAuthSessionValid(headerReq, cookieSession.user.id);
      if (cookieOk) return cookieSession;
    }

    return null;
  } catch {
    return null;
  }
}

/** Vitrine et diagnostics : session portail réellement valide (cookie sv ou scorp_sess). */
export async function hasValidScorpPortalSession(formData?: FormData | null): Promise<boolean> {
  const session = await getScorpServerSession(formData);
  return Boolean(session?.user?.id);
}

function requestSearchParams(request: NextRequest | Request): URLSearchParams {
  if ("nextUrl" in request) return request.nextUrl.searchParams;
  return new URL(request.url).searchParams;
}

/** Route Handlers : même priorité cookie / JWT que getScorpServerSession. */
export async function resolveScorpSessionFromRequest(
  request: NextRequest | Request,
): Promise<Session | null> {
  const cookieSession = await auth();
  const carriedRaw = carriedScorpSessRaw(request);

  if (carriedRaw) {
    const payload = await decodeScorpSessionJwt(carriedRaw.trim(), request);
    if (payload?.sub) return sessionFromJwtPayload(payload);
  }

  const handoffRaw = cefHandoffRawFromRequest(request);
  if (handoffRaw) {
    const handoffJwt = await scorpSessionJwtFromCefHandoff(handoffRaw, request);
    if (handoffJwt) {
      const fromHandoff = await sessionFromScorpSessJwt(handoffJwt);
      if (fromHandoff?.user?.id) return fromHandoff;
    }
  }

  if (cookieSession?.user?.id) {
    const cookieOk = await cookieAuthSessionValid(request, cookieSession.user.id);
    if (cookieOk) return cookieSession;
  }

  return null;
}

export async function scorpJwtPayloadFromRequest(
  request: NextRequest | Request,
): Promise<Record<string, unknown> | null> {
  const raw =
    requestSearchParams(request).get(SCORP_CEF_SESS_QUERY)?.trim() ||
    request.headers.get(SCORP_CEF_SESS_HEADER)?.trim() ||
    null;
  if (!raw) return null;
  return decodeScorpSessionJwt(raw, request);
}