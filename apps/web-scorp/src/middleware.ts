/**
 * Edge : décode le JWT cookie ou scorp_sess, sans contrôle sessionVersion (Prisma interdit).
 * La session réellement valide est vérifiée côté Node via getScorpServerSession.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getScorpAuthToken } from "@/lib/middleware-auth-token";
import { appendClearScorpAuthCookies } from "@/lib/scorp-clear-auth-cookies";
import { satisfiesClientPortalRank } from "@/lib/portal/middleware-client-rank";
import { MIN_LEDGER_RANK, SITE_ROLE_RANK } from "@/lib/site-role";
import { SCORP_LOGGED_OUT_COOKIE } from "@/lib/portal/scorp-clear-session-cookies";
import {
  SCORP_CEF_HANDOFF_HEADER,
  SCORP_CEF_HANDOFF_QUERY,
  SCORP_CEF_SESS_HEADER,
  SCORP_CEF_SESS_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";
import { cefHandoffFromPathname } from "@/lib/portal/scorp-cef-handoff-resolve";
import { preferScorpTabletUiFromSearchParams } from "@/lib/portal/scorp-tablet-request";
import { preferScorpCefLoginFlow, preferScorpNuiEmbedContext } from "@/lib/scorp-cef-client";
import { scorpCefLoginPageUrl } from "@/lib/portal/cef-login-redirect-url";
import { scorpSessionCookieNameCandidates } from "@/lib/scorp-auth-cookies";
import { scorpAuthSecureCookie } from "@/lib/portal/scorp-auth-secure-cookie";

function sessionJwtFromRequestCookies(request: NextRequest): string | null {
  const secure = scorpAuthSecureCookie(request);
  const names = scorpSessionCookieNameCandidates(secure);
  for (const name of names) {
    const value = request.cookies.get(name)?.value?.trim();
    if (value) return value;
  }
  return null;
}

function appendCefSessToPortalUrl(
  portal: URL,
  request: NextRequest,
  cefSessQuery: string | null,
  cefFlow: boolean,
) {
  const raw =
    cefSessQuery?.trim() ||
    (cefFlow ? sessionJwtFromRequestCookies(request) : null);
  if (raw) portal.searchParams.set(SCORP_CEF_SESS_QUERY, raw);
}

function allowNuiEmbed(
  response: NextResponse,
  request: NextRequest,
  pathname: string,
  cefFlow: boolean,
): NextResponse {
  const tablet = request.nextUrl.searchParams.get("tablet") === "1";
  const embed =
    preferScorpNuiEmbedContext(request.headers, {
      tabletQuery: tablet,
      cefLoginIntent: cefFlow,
    }) || tablet;
  const apiCefLoginPost = pathname === "/api/portal/login/cef" && request.method === "POST";
  const frameablePath =
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname.startsWith("/portal") ||
    pathname === "/api/portal/login/cef";
  if ((embed || apiCefLoginPost) && frameablePath) {
    response.headers.set("Content-Security-Policy", "frame-ancestors *");
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cefSess = request.nextUrl.searchParams.get(SCORP_CEF_SESS_QUERY);
  const cefSessTrimmed = cefSess?.trim() || null;
  const cefHandoff = request.nextUrl.searchParams.get(SCORP_CEF_HANDOFF_QUERY);
  const cefHandoffPath = cefHandoffFromPathname(pathname);
  const cefHandoffTrimmed = cefHandoff?.trim() || cefHandoffPath || null;
  let token = await getScorpAuthToken(request);
  const userId = token?.sub as string | undefined;
  const cefFlow = preferScorpCefLoginFlow(request.headers, {
    tabletQuery: request.nextUrl.searchParams.get("tablet") === "1",
  });
  const effectiveUserId =
    cefFlow && !cefSessTrimmed && !cefHandoffTrimmed && !token?.cef ? undefined : userId;
  const siteRole = (token?.siteRole as string | undefined) ?? "VISITOR";
  const ledgerAccess = Boolean(token?.ledgerAccess);
  const isMod = Boolean(token?.isMod);

  /** Recopie uniquement jeton/handoff déjà sur la requête (query ou header CEF), jamais depuis cookie. */
  const withCefSessQuery = (url: URL) => {
    let sess = cefSessTrimmed;
    if (!sess && cefFlow) {
      sess = request.headers.get(SCORP_CEF_SESS_HEADER)?.trim() || null;
    }
    if (sess) url.searchParams.set(SCORP_CEF_SESS_QUERY, sess);
    const handoffQuery = cefHandoff?.trim();
    if (handoffQuery) url.searchParams.set(SCORP_CEF_HANDOFF_QUERY, handoffQuery);
    return url;
  };

  const continueWithCarriedSess = () => {
    const requestHeaders = new Headers(request.headers);
    if (pathname.startsWith("/portal")) {
      requestHeaders.set("x-scorp-pathname", pathname);
    }
    if (!cefSessTrimmed && !cefHandoffTrimmed) {
      return allowNuiEmbed(
        NextResponse.next({ request: { headers: requestHeaders } }),
        request,
        pathname,
        cefFlow,
      );
    }
    if (cefSessTrimmed) requestHeaders.set(SCORP_CEF_SESS_HEADER, cefSessTrimmed);
    if (cefHandoffTrimmed) requestHeaders.set(SCORP_CEF_HANDOFF_HEADER, cefHandoffTrimmed);
    return allowNuiEmbed(
      NextResponse.next({ request: { headers: requestHeaders } }),
      request,
      pathname,
      cefFlow,
    );
  };

  const isLoginPath = pathname === "/login" || pathname.startsWith("/login/");

  if (isLoginPath) {
    if (pathname === "/login/cef-probe") {
      return continueWithCarriedSess();
    }

    if (pathname === "/login" && request.nextUrl.searchParams.get("error") === "session_invalid") {
      const res = NextResponse.next();
      appendClearScorpAuthCookies(res);
      return res;
    }

    const loggedOutHint =
      request.cookies.get(SCORP_LOGGED_OUT_COOKIE)?.value === "1" ||
      request.nextUrl.searchParams.get("logged_out") === "1";
    const err = request.nextUrl.searchParams.get("error");
    const sessionRejected =
      err === "session" || err === "session_invalid" || err === "cef_form";
    const carriedOk =
      Boolean(cefSessTrimmed) || Boolean(cefHandoffTrimmed) || Boolean(token?.cef);
    const tabletLoginContext =
      cefFlow ||
      pathname.startsWith("/login/cef") ||
      preferScorpTabletUiFromSearchParams(request.headers, request.nextUrl.searchParams);

    if (userId && !loggedOutHint && !sessionRejected) {
      if (err !== "acces_refuse") {
        if (tabletLoginContext && !carriedOk) {
          return continueWithCarriedSess();
        }
        const portal = new URL("/portal", request.url);
        appendCefSessToPortalUrl(portal, request, cefSess, cefFlow);
        if (cefHandoff) {
          portal.searchParams.set(SCORP_CEF_HANDOFF_QUERY, cefHandoff);
        }
        return allowNuiEmbed(NextResponse.redirect(portal), request, "/portal", cefFlow);
      }
    }
    if (
      request.method === "GET" &&
      pathname === "/login" &&
      request.nextUrl.searchParams.get("legacy") !== "1" &&
      preferScorpCefLoginFlow(request.headers, {
        tabletQuery: request.nextUrl.searchParams.get("tablet") === "1",
      })
    ) {
      const minimal = new URL("/login/cef", request.url);
      for (const key of ["callbackUrl", "error", "logged_out", "clean", "cef_hint"]) {
        const v = request.nextUrl.searchParams.get(key);
        if (v) minimal.searchParams.set(key, v);
      }
      return NextResponse.redirect(minimal);
    }
    if (
      request.method === "GET" &&
      pathname === "/login" &&
      request.nextUrl.searchParams.get("tablet") !== "1" &&
      preferScorpCefLoginFlow(request.headers, { tabletQuery: false })
    ) {
      const loginUrl = new URL("/login/cef", request.url);
      for (const key of ["callbackUrl", "error"]) {
        const v = request.nextUrl.searchParams.get(key);
        if (v) loginUrl.searchParams.set(key, v);
      }
      return NextResponse.redirect(loginUrl);
    }
    return continueWithCarriedSess();
  }

  const ledgerApi = pathname.startsWith("/api/ledger");
  const ledgerPage = pathname === "/ledger" || pathname.startsWith("/ledger/");

  if (ledgerApi || ledgerPage) {
    if (!effectiveUserId) {
      if (ledgerApi) {
        const accept = request.headers.get("accept") ?? "";
        if (accept.includes("application/json")) {
          return NextResponse.json({ error: "unauthorized" }, { status: 401 });
        }
      }
      const loginTarget = cefFlow
        ? scorpCefLoginPageUrl("session")
        : new URL("/login?callbackUrl=/ledger", request.url);
      return NextResponse.redirect(withCefSessQuery(loginTarget));
    }
    if (!ledgerAccess || (SITE_ROLE_RANK[siteRole] ?? 0) < MIN_LEDGER_RANK) {
      if (ledgerApi) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(withCefSessQuery(new URL("/portal", request.url)));
    }
    const unlockPath = pathname === "/ledger/unlock";
    if (!unlockPath) {
      const gateCookie = request.cookies.get("seo_ledger_gate")?.value;
      const gateJwt = Boolean(token?.ledgerGate);
      if (!gateCookie && !gateJwt) {
        if (ledgerApi) {
          return NextResponse.json({ error: "ledger_gate_required" }, { status: 401 });
        }
        return NextResponse.redirect(withCefSessQuery(new URL("/ledger/unlock", request.url)));
      }
    }
  }

  if (pathname.startsWith("/admin")) {
    if (!isMod) {
      return NextResponse.redirect(withCefSessQuery(new URL("/portal", request.url)));
    }
  }

  if (pathname.startsWith("/portal")) {
    if (!effectiveUserId && !cefSessTrimmed && !cefHandoffTrimmed) {
      const loginFail = cefFlow
        ? scorpCefLoginPageUrl("session")
        : new URL("/login?error=session", request.url);
      return NextResponse.redirect(withCefSessQuery(loginFail));
    }
    const rankUserId = effectiveUserId ?? userId;
    if (rankUserId) {
      const clientPortal = await satisfiesClientPortalRank(siteRole, rankUserId);
      if (!clientPortal) {
        if (pathname === "/portal" || pathname.startsWith("/portal?")) {
          return NextResponse.redirect(withCefSessQuery(new URL("/onboarding", request.url)));
        }
        if (
          pathname.startsWith("/portal/tools") ||
          pathname.startsWith("/portal/matters") ||
          pathname.startsWith("/portal/conventions") ||
          pathname.startsWith("/portal/entreprise") ||
          pathname.startsWith("/portal/inbox") ||
          pathname.startsWith("/portal/code") ||
          pathname.startsWith("/portal/clients")
        ) {
          return NextResponse.redirect(withCefSessQuery(new URL("/onboarding", request.url)));
        }
      }
    }
  }

  return continueWithCarriedSess();
}

export const config = {
  matcher: [
    "/login",
    "/login/:path*",
    "/ledger",
    "/ledger/:path*",
    "/api/ledger",
    "/api/ledger/:path*",
    "/api/portal/:path*",
    "/admin/:path*",
    "/portal",
    "/portal/:path*",
  ],
};
