import type { PortalToolKind } from "@/components/portal/PortalToolIcon";
import { facadePortalContracts, facadePortalLegalActs, facadePortalNav } from "@/content/facade";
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
    { href: "/portal", label: facadePortalNav.home, exact: true },
    { href: "/portal/compte", label: facadePortalNav.account, tool: "account" },
  ];

  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);
  const client = hasMinRole(user.siteRole, SiteRole.CLIENT);
  const employerAccess = options?.employerPortalAccess === true;

  if (client) {
    items.push({ href: "/portal/code", label: facadePortalNav.code, tool: "code" });
    items.push({
      href: "/portal/matters",
      label: staff ? facadePortalNav.mattersStaff : facadePortalNav.mattersClient,
      tool: "matters",
    });
    if (!staff) {
      items.push({ href: "/portal/inbox", label: facadePortalNav.inboxClient, tool: "inbox" });
    }
  }

  if (employerAccess) {
    items.push({
      href: "/portal/tools/contracts",
      label: staff ? facadePortalNav.structureHubStaff : facadePortalNav.structureHub,
      tool: "contracts",
    });
  }

  if (staff) {
    items.push({ href: "/portal/clients", label: "Clients", tool: "clients" });
    items.push({ href: "/portal/inbox", label: facadePortalNav.inboxStaff, tool: "inbox" });
    items.push({ href: "/portal/tools/sentence", label: "Calculateur de peine", tool: "sentence" });
    items.push({
      href: "/portal/tools/legal-acts",
      label: facadePortalLegalActs.navLabel,
      tool: "legalActs",
    });
  }

  if (hasMinRole(user.siteRole, SiteRole.MANAGER)) {
    items.push({
      href: "/portal/tools/commis-bordereau",
      label: "Bordereau commis",
      tool: "commis",
    });
  }

  if (user.khandralasModerator) {
    items.push({ href: "/admin", label: "Administration", tool: "admin" });
  }

  return items;
}

export type CommandPaletteTool = {
  id: string;
  label: string;
  href: string;
  group: string;
};

export function buildCommandPaletteTools(
  user: PortalNavUser,
  options?: PortalNavOptions,
): CommandPaletteTool[] {
  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);
  const tools = buildPortalNav(user, options)
    .filter((i) => i.href !== "/portal" && i.href !== "/portal/compte")
    .map((i) => ({
      id: i.href.replace(/\//g, "-").replace(/^-/, ""),
      label: i.label,
      href: i.href,
      group: "Outils",
    }));
  if (staff && options?.employerPortalAccess === true) {
    tools.push({
      id: "b2b-conventions",
      label: facadePortalContracts.interOrgContractLink,
      href: "/portal/conventions",
      group: "Outils",
    });
  }
  return tools;
}