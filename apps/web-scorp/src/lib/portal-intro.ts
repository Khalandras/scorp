export const PORTAL_BOOT_SESSION_KEY = "klf-portal-boot-v1";

export const PORTAL_BOOT_MS = {
  lineStagger: 180,
  progress: 1100,
  sweepDelay: 750,
  total: 1500,
} as const;

export function hasPortalBootPlayed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return Boolean(sessionStorage.getItem(PORTAL_BOOT_SESSION_KEY));
  } catch {
    return true;
  }
}

export function markPortalBootPlayed(): void {
  try {
    sessionStorage.setItem(PORTAL_BOOT_SESSION_KEY, "1");
  } catch {
    /* ignore */
  }
}