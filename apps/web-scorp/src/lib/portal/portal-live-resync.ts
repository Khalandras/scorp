export const PORTAL_LIVE_RESYNC_EVENT = "scorp-portal-live-resync";

export function requestPortalLiveResync(scope?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PORTAL_LIVE_RESYNC_EVENT, { detail: { scope } }));
}