import type { SiteRole } from "@khalandras/db-scorp";

/** Rôles vitrine / portail (évite d'importer Prisma dans le middleware). */
export const SITE_ROLE_RANK: Record<string, number> = {
  VISITOR: 0,
  CLIENT: 1,
  ASSISTANT: 2,
  MANAGER: 3,
  CEO: 4,
};

export const MIN_LEDGER_RANK = 2;
export const MIN_CLIENT_RANK = 1;

export function hasMinRole(role: SiteRole, minimum: SiteRole): boolean {
  return (SITE_ROLE_RANK[role] ?? 0) >= (SITE_ROLE_RANK[minimum] ?? 0);
}