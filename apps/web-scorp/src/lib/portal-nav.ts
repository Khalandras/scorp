import type { PortalToolKind } from "@/components/portal/PortalToolIcon";
import { facadePortalLegalActs } from "@/content/facade";
import { hasMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";

export type PortalNavUser = {
  siteRole: SiteRole;
  ledgerAccess: boolean;
  khandralasModerator: boolean;
};

export type PortalNavOptions = {
  employerPortalAccess?: boolean;
};

export type PortalNavItem = {
  href: string;
  label: string;
  tool?: PortalToolKind;
  exact?: boolean;
  badge?: number;
};

export function buildPortalNav(user: PortalNavUser, options?: PortalNavOptions): PortalNavItem[] {
  const items: PortalNavItem[] = [
    { href: "/portal", label: "Accueil", exact: true },
    { href: "/portal/compte", label: "Mon compte", tool: "account" },
  ];

  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);
  const client = hasMinRole(user.siteRole, SiteRole.CLIENT);
  const employerAccess = options?.employerPortalAccess === true;

  if (client) {
    items.push({ href: "/portal/code", label: "Code", tool: "code" });
    items.push({
      href: "/portal/matters",
      label: staff ? "Affaires" : "Mon dossier",
      tool: "matters",
    });
    if (!staff) {
      items.push({ href: "/portal/inbox", label: "Échanges", tool: "matters" });
    }
  }

  if (employerAccess) {
    items.push({
      href: "/portal/tools/contracts",
      label: "Mandats clients",
      tool: "contracts",
    });
    items.push({
      href: "/portal/conventions",
      label: "Conventions B2B",
      tool: "contracts",
    });
  }

  if (staff) {
    items.push({ href: "/portal/clients", label: "Clients", tool: "matters" });
    items.push({ href: "/portal/inbox", label: "Boîte de réception", tool: "matters" });
    items.push({ href: "/portal/tools/sentence", label: "Calculateur de peine", tool: "sentence" });
    items.push({
      href: "/portal/tools/legal-acts",
      label: facadePortalLegalActs.navLabel,
      tool: "matters",
    });
  }

  if (hasMinRole(user.siteRole, SiteRole.MANAGER)) {
    items.push({
      href: "/portal/tools/commis-bordereau",
      label: "Bordereau commis",
      tool: "matters",
    });
  }

  if (user.khandralasModerator) {
    items.push({ href: "/admin", label: "Administration", tool: "admin" });
  }

  return items;
}