import type { PortalNavSection } from "@/lib/portal-nav";

/** Émis par la cloche après chaque lecture du résumé ; le menu l'écoute. */
export const PORTAL_NAV_BADGES_EVENT = "scorp-portal-nav-badges";
/** À émettre quand une alerte vient d'être traitée dans la page. */
export const PORTAL_ALERTS_REFRESH_EVENT = "scorp-portal-alerts-refresh";

export type PortalNavBadges = Record<string, number>;

export function applyNavBadges(sections: PortalNavSection[], badges: PortalNavBadges): PortalNavSection[] {
  return sections.map((s) => ({
    ...s,
    items: s.items.map((i) => ((badges[i.href] ?? 0) > 0 ? { ...i, badge: badges[i.href] } : i)),
  }));
}
