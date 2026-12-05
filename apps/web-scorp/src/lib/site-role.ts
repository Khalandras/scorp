/** Rôles vitrine / portail (évite d’importer Prisma dans le middleware). */
export const SITE_ROLE_RANK: Record<string, number> = {
  VISITOR: 0,
  CLIENT: 1,
  ASSISTANT: 2,
  MANAGER: 3,
  CEO: 4,
};

export const MIN_LEDGER_RANK = 2;
export const MIN_CLIENT_RANK = 1;
