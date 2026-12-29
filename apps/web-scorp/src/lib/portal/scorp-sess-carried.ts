import type { NextRequest } from "next/server";
import {
  SCORP_CEF_SESS_HEADER,
  SCORP_CEF_SESS_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";

/** Edge : cookie Auth.js valide si sub présent (claim sv optionnel sur scorp prod). */
export function cookieJwtHasFiniteSessionVersion(token: Record<string, unknown> | null): boolean {
  return Boolean(token?.sub);
}

export function carriedScorpSessRaw(
  request: NextRequest | Request,
  formData?: FormData | null,
): string | null {
  const fromForm =
    formData != null
      ? String(formData.get(SCORP_CEF_SESS_QUERY) ?? "").trim() || null
      : null;
  if ("nextUrl" in request) {
    const q = request.nextUrl.searchParams.get(SCORP_CEF_SESS_QUERY)?.trim();
    if (q) return q;
  } else {
    try {
      const q = new URL(request.url).searchParams.get(SCORP_CEF_SESS_QUERY)?.trim();
      if (q) return q;
    } catch {
      /* ignore */
    }
  }
  const header = request.headers.get(SCORP_CEF_SESS_HEADER)?.trim();
  if (header) return header;
  if (fromForm) return fromForm;
  return null;
}

/** Cookie navigateur prioritaire ; JWT porté si CEF, ledgerGate frais, ou pas de cookie. */
export function pickScorpAuthPayload(
  cookieToken: Record<string, unknown> | null,
  carriedToken: Record<string, unknown> | null,
  opts?: { cefStrict?: boolean },
): Record<string, unknown> | null {
  if (opts?.cefStrict && carriedToken?.sub) return carriedToken;
  if (opts?.cefStrict) return null;
  if (!carriedToken?.sub) return cookieToken;
  if (!cookieToken?.sub) return carriedToken;
  if (Boolean(carriedToken.ledgerGate) && !cookieToken.ledgerGate) return carriedToken;
  if (Boolean(carriedToken.cef)) return carriedToken;
  return cookieToken;
}