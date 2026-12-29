import type { NextRequest } from "next/server";
import {
  SCORP_CEF_ENTRY_PREFIX,
  SCORP_CEF_HANDOFF_HEADER,
  SCORP_CEF_HANDOFF_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";
import { verifyCefHandoffCode } from "@/lib/portal/cef-handoff-code";
import { buildScorpSessionJwt } from "@/lib/portal/scorp-session-jwt";

export function cefHandoffFromPathname(pathname: string): string | null {
  const prefix = `${SCORP_CEF_ENTRY_PREFIX}/`;
  if (!pathname.startsWith(prefix)) return null;
  const segment = pathname.slice(prefix.length).split("/")[0]?.trim();
  if (!segment) return null;
  try {
    return decodeURIComponent(segment).trim() || null;
  } catch {
    return segment;
  }
}

export function cefPortalEntryPath(handoffCode: string): string {
  const code = handoffCode.trim();
  return `${SCORP_CEF_ENTRY_PREFIX}/${encodeURIComponent(code)}`;
}

/** Entrée portail tablette via query (URL plus courte pour le hop CEF). */
export function cefPortalHandoffLandingUrl(handoffCode: string, baseUrl: string): string {
  const url = new URL("/portal", baseUrl);
  url.searchParams.set(SCORP_CEF_HANDOFF_QUERY, handoffCode.trim());
  return url.toString();
}

export function cefHandoffRawFromRequest(request: NextRequest | Request): string | null {
  if ("nextUrl" in request) {
    const q = request.nextUrl.searchParams.get(SCORP_CEF_HANDOFF_QUERY)?.trim();
    if (q) return q;
  } else {
    try {
      const q = new URL(request.url).searchParams.get(SCORP_CEF_HANDOFF_QUERY)?.trim();
      if (q) return q;
    } catch {
      /* ignore */
    }
  }
  const header = request.headers.get(SCORP_CEF_HANDOFF_HEADER)?.trim();
  if (header) return header;
  const pathname =
    "nextUrl" in request
      ? request.nextUrl.pathname
      : (() => {
          try {
            return new URL(request.url).pathname;
          } catch {
            return null;
          }
        })();
  if (pathname) {
    const fromPath = cefHandoffFromPathname(pathname);
    if (fromPath) return fromPath;
  }
  return null;
}

/** Échange le code court CEF en JWT session tablette (Node, avec Prisma). */
export async function scorpSessionJwtFromCefHandoff(
  handoffCode: string,
  request: Request | NextRequest,
): Promise<string | null> {
  const userId = await verifyCefHandoffCode(handoffCode);
  if (!userId) return null;
  return buildScorpSessionJwt(userId, request, { cefTablet: true });
}