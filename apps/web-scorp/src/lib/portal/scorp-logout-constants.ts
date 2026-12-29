export const SCORP_LOGOUT_AT_KEY = "scorp_logout_at";
/** Fenêtre pendant laquelle on ignore scorp_sess recyclé depuis l’URL (favori tablette). */
export const SCORP_LOGOUT_SUPPRESS_MS = 2 * 60 * 1000;

export function isScorpLogoutSuppressActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = sessionStorage.getItem(SCORP_LOGOUT_AT_KEY);
    if (!raw) return false;
    const at = Number.parseInt(raw, 10);
    if (!Number.isFinite(at)) return false;
    return Date.now() - at < SCORP_LOGOUT_SUPPRESS_MS;
  } catch {
    return false;
  }
}

export function clearScorpLogoutSuppress() {
  try {
    sessionStorage.removeItem(SCORP_LOGOUT_AT_KEY);
  } catch {
    /* ignore */
  }
}