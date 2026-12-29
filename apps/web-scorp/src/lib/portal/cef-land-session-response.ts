import { NextResponse } from "next/server";
import { verifyCefHandoffCode } from "@/lib/portal/cef-handoff-code";
import { attachScorpSessionCookie } from "@/lib/portal/scorp-session-cookie";
import { buildScorpSessionJwt } from "@/lib/portal/scorp-session-jwt";
import { scorpAuthBaseUrl } from "@/lib/scorp-auth-base-url";
import { applyScorpSessionCookieClears } from "@/lib/portal/scorp-clear-session-cookies";
import { scorpCefLoginPageUrl } from "@/lib/portal/cef-login-redirect-url";
import { cefPortalHandoffLandingUrl } from "@/lib/portal/scorp-cef-handoff-resolve";
import { buildCefHopHtml } from "@/lib/portal/cef-hop-html";

export function safeCefLandNextPath(raw: string | null | undefined): string {
  const path = raw?.trim();
  if (path?.startsWith("/") && !path.startsWith("//") && path !== "/") {
    return path;
  }
  return "/portal";
}

export type CefLandSessionResult =
  | { ok: true; response: NextResponse }
  | { ok: false; response: NextResponse };

type PreparedLand =
  | { ok: false; response: NextResponse }
  | { ok: true; handoff: string; entryUrl: string; userId: string; sessionJwt: string };

async function prepareCefLand(
  request: Request,
  code: string | null,
): Promise<PreparedLand> {
  if (!code?.trim()) {
    return {
      ok: false,
      response: NextResponse.redirect(
        scorpCefLoginPageUrl("session", { hint: "rej:land" }),
        303,
      ),
    };
  }

  const handoff = code.trim();
  const userId = await verifyCefHandoffCode(handoff);
  if (!userId) {
    return {
      ok: false,
      response: NextResponse.redirect(
        scorpCefLoginPageUrl("session", { hint: "rej:land" }),
        303,
      ),
    };
  }

  const sessionJwt = await buildScorpSessionJwt(userId, request, { cefTablet: true });
  if (!sessionJwt) {
    return {
      ok: false,
      response: NextResponse.redirect(scorpCefLoginPageUrl("Configuration"), 303),
    };
  }

  const entryUrl = cefPortalHandoffLandingUrl(handoff, scorpAuthBaseUrl());

  return { ok: true, handoff, entryUrl, userId, sessionJwt };
}

async function attachCefLandCookies(
  response: NextResponse,
  request: Request,
  userId: string,
  sessionJwt: string,
): Promise<boolean> {
  applyScorpSessionCookieClears(response, { cefTablet: true }, request);
  return Boolean(
    await attachScorpSessionCookie(
      response,
      request,
      userId,
      { cefTablet: true },
      sessionJwt,
    ),
  );
}

/** Pose cookie tablette et redirige vers /portal?cef_handoff= (303). */
export async function buildCefLandSessionResponse(
  request: Request,
  code: string | null,
  nextRaw: string | null | undefined,
): Promise<CefLandSessionResult> {
  void safeCefLandNextPath(nextRaw);

  const prepared = await prepareCefLand(request, code);
  if (!prepared.ok) {
    return { ok: false, response: prepared.response };
  }

  const response = NextResponse.redirect(prepared.entryUrl, 303);
  const attached = await attachCefLandCookies(
    response,
    request,
    prepared.userId,
    prepared.sessionJwt,
  );
  if (!attached) {
    return {
      ok: false,
      response: NextResponse.redirect(scorpCefLoginPageUrl("Configuration"), 303),
    };
  }

  return { ok: true, response };
}

/** Réponse HTML 200 après login CEF (évite enchaînement 303 fragile). */
export async function buildCefLandHopHtmlResponse(
  request: Request,
  code: string | null,
  nextRaw: string | null | undefined,
): Promise<CefLandSessionResult> {
  void safeCefLandNextPath(nextRaw);

  const prepared = await prepareCefLand(request, code);
  if (!prepared.ok) {
    return { ok: false, response: prepared.response };
  }

  const html = buildCefHopHtml(prepared.entryUrl, prepared.sessionJwt, prepared.handoff);
  const response = new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "frame-ancestors *",
    },
  });
  const attached = await attachCefLandCookies(
    response,
    request,
    prepared.userId,
    prepared.sessionJwt,
  );
  if (!attached) {
    return {
      ok: false,
      response: NextResponse.redirect(scorpCefLoginPageUrl("Configuration"), 303),
    };
  }

  return { ok: true, response };
}
