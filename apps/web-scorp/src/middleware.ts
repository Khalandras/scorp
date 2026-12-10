import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getScorpAuthToken } from "@/lib/middleware-auth-token";
import { appendClearScorpAuthCookies } from "@/lib/scorp-clear-auth-cookies";
import { MIN_CLIENT_RANK, MIN_LEDGER_RANK, SITE_ROLE_RANK } from "@/lib/site-role";
import { satisfiesClientPortalRank } from "@/lib/portal/middleware-client-rank";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = await getScorpAuthToken(request);
  const userId = token?.sub as string | undefined;
  const siteRole = (token?.siteRole as string | undefined) ?? "VISITOR";
  const ledgerAccess = Boolean(token?.ledgerAccess);
  const isMod = Boolean(token?.isMod);

  if (pathname === "/login") {
    const err = request.nextUrl.searchParams.get("error");
    if (err === "session_invalid") {
      const res = NextResponse.next();
      appendClearScorpAuthCookies(res);
      return res;
    }
    return NextResponse.next();
  }

  const ledgerApi = pathname.startsWith("/api/ledger");
  const ledgerPage = pathname === "/ledger" || pathname.startsWith("/ledger/");

  if (ledgerApi || ledgerPage) {
    if (!userId) {
      return new NextResponse(null, { status: 404 });
    }
    if (!ledgerAccess || (SITE_ROLE_RANK[siteRole] ?? 0) < MIN_LEDGER_RANK) {
      return new NextResponse(null, { status: 404 });
    }
    const unlockPath = pathname === "/ledger/unlock";
    if (!unlockPath) {
      const gate = request.cookies.get("seo_ledger_gate")?.value;
      if (!gate) {
        if (ledgerApi) {
          return new NextResponse(null, { status: 404 });
        }
        return NextResponse.redirect(new URL("/ledger/unlock", request.url));
      }
    }
  }

  if (pathname.startsWith("/admin")) {
    if (!isMod) {
      return NextResponse.redirect(new URL("/portal", request.url));
    }
  }

  if (pathname.startsWith("/portal")) {
    if (!userId) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    const clientPortal = await satisfiesClientPortalRank(siteRole, userId);
    if (!clientPortal) {
      if (pathname === "/portal" || pathname.startsWith("/portal?")) {
        return NextResponse.redirect(new URL("/onboarding", request.url));
      }
      if (
        pathname.startsWith("/portal/tools") ||
        pathname.startsWith("/portal/matters") ||
        pathname.startsWith("/portal/conventions") ||
        pathname.startsWith("/portal/entreprise") ||
        pathname.startsWith("/portal/inbox") ||
        pathname.startsWith("/portal/code")
      ) {
        return NextResponse.redirect(new URL("/onboarding", request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/ledger",
    "/ledger/:path*",
    "/api/ledger",
    "/api/ledger/:path*",
    "/admin/:path*",
    "/portal",
    "/portal/:path*",
  ],
};
