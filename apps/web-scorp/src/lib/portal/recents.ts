export type PortalRecent = { href: string; label: string; at: number };

const KEY = "scorp-portal-recents";
const MAX = 8;

export function readPortalRecents(): PortalRecent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PortalRecent[];
    return Array.isArray(parsed) ? parsed.slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function pushPortalRecent(entry: { href: string; label: string }) {
  if (typeof window === "undefined") return;
  try {
    const prev = readPortalRecents().filter((r) => r.href !== entry.href);
    const next: PortalRecent[] = [{ ...entry, at: Date.now() }, ...prev].slice(0, MAX);
    sessionStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("scorp-portal-recents"));
  } catch {
    /* ignore */
  }
}