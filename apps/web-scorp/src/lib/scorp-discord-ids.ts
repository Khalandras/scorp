import { SiteRole } from "@khalandras/db-scorp";

function parseIdList(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

export function ceoDiscordIds(): Set<string> {
  return parseIdList(process.env.CEO_DISCORD_IDS);
}

export function partnerDiscordIds(): Set<string> {
  return parseIdList(process.env.PARTNER_DISCORD_IDS);
}

export type DiscordBootstrap = {
  isCeo: boolean;
  siteRole: SiteRole;
  khandralasModerator: boolean;
  ledgerAccess: boolean;
  showOnVitrine: boolean;
};

/** Promotion auto au premier login Discord (IDs listés dans .env). */
export function discordBootstrapForId(discordId: string): DiscordBootstrap {
  if (ceoDiscordIds().has(discordId)) {
    return {
      isCeo: true,
      siteRole: SiteRole.CEO,
      khandralasModerator: true,
      ledgerAccess: true,
      showOnVitrine: true,
    };
  }
  if (partnerDiscordIds().has(discordId)) {
    return {
      isCeo: false,
      siteRole: SiteRole.MANAGER,
      khandralasModerator: false,
      ledgerAccess: true,
      showOnVitrine: true,
    };
  }
  return {
    isCeo: false,
    siteRole: SiteRole.VISITOR,
    khandralasModerator: false,
    ledgerAccess: false,
    showOnVitrine: false,
  };
}