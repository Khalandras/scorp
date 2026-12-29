import type { SiteRole } from "@khalandras/db-scorp";

export type ScorpSessionUserRow = {
  id: string;
  siteRole: SiteRole;
  ledgerAccess: boolean;
  isBanned: boolean;
  khandralasModerator: boolean;
  isCeo: boolean;
  sessionVersion?: number;
  profile: { displayName: string | null; avatarUrl?: string | null } | null;
};

export function applyScorpUserToJwt(
  token: Record<string, unknown>,
  user: ScorpSessionUserRow,
  discord?: { name: string | null; picture: string | null },
) {
  token.sub = user.id;
  token.siteRole = user.siteRole;
  token.ledgerAccess = user.ledgerAccess;
  token.isBanned = user.isBanned;
  token.isMod = user.khandralasModerator || user.isCeo;
  token.displayName = user.profile?.displayName ?? discord?.name ?? null;
  token.sv = user.sessionVersion ?? 0;
  if (discord?.name) token.name = discord.name;
  if (discord?.picture) token.picture = discord.picture;
  const avatar = user.profile?.avatarUrl?.trim();
  if (avatar?.startsWith("https://") || avatar?.startsWith("/api/")) {
    token.picture = avatar;
  }
}

export function applyScorpCefTabletClaims(token: Record<string, unknown>) {
  token.cef = true;
}

export function applyLedgerGateClaim(token: Record<string, unknown>) {
  token.ledgerGate = true;
  token.ledgerGateAt = Date.now();
}