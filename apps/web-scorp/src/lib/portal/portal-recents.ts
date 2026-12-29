export const PORTAL_RECENTS_KEY = "portal_recents";

export type PortalRecentEntry = {
  href: string;
  label: string;
};

export function readPortalRecents(): PortalRecentEntry[] {
  try {
    const raw = sessionStorage.getItem(PORTAL_RECENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PortalRecentEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => e?.href && e?.label).slice(0, 5);
  } catch {
    return [];
  }
}

export function pushPortalRecent(entry: PortalRecentEntry) {
  try {
    const prev = readPortalRecents().filter((e) => e.href !== entry.href);
    const next = [entry, ...prev].slice(0, 5);
    sessionStorage.setItem(PORTAL_RECENTS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("portal-recents-change"));
  } catch {
    /* ignore */
  }
}

export function labelFromPortalPath(pathname: string): string {
  const map: Record<string, string> = {
    "/portal": "Accueil",
    "/portal/compte": "Mon compte",
    "/portal/code": "Bibliothèque",
    "/portal/matters": "Affaires",
    "/portal/inbox": "Boîte",
    "/portal/tools/sentence": "Calculateur",
    "/portal/tools/contracts": "Mandats",
    "/portal/tools/commis-bordereau": "Bordereau",
    "/portal/conventions": "Conventions",
  };
  if (map[pathname]) return map[pathname];
  if (pathname === "/portal/code/ask") return "Question";
  if (pathname.startsWith("/portal/code/article/")) return "Article";
  if (pathname.startsWith("/portal/matters/")) return "Dossier";
  if (pathname.startsWith("/portal/clients/")) return "Client";
  if (pathname.startsWith("/portal/tools/")) return "Outils";
  if (pathname.startsWith("/admin")) return "Admin";
  return "Portail";
}