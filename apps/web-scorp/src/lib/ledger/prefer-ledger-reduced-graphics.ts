import { isScorpCefBrowser } from "@/lib/scorp-cef-client";
import { SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";

export function readCefSessFromSessionStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(SCORP_CEF_SESS_QUERY);
  } catch {
    return null;
  }
}

/** Contexte CEF / tablette (fetch session, pas de downgrade visuel). */
export function preferLedgerCefSession(): boolean {
  if (typeof window === "undefined") return false;
  return isScorpCefBrowser() || Boolean(readCefSessFromSessionStorage());
}

/** Réduit particules et ticks simulation en CEF, glyphes et liens inchangés. */
export function preferLedgerCefReducedMotion(): boolean {
  return preferLedgerCefSession();
}

/** @deprecated Utiliser preferLedgerCefSession ou preferLedgerCefReducedMotion */
export function preferLedgerCefLiteGraphics(): boolean {
  return preferLedgerCefSession();
}

/** @deprecated Utiliser preferLedgerCefLiteGraphics */
export function preferLedgerReducedGraphics(): boolean {
  return preferLedgerCefSession();
}