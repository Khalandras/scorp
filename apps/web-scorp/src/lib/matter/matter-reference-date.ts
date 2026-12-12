import { MatterOrigin } from "@khalandras/db-scorp";

/** Date affichée / tri chrono : faits RP, pas la saisie tardive en portail. */
export function matterReferenceDate(input: {
  origin: MatterOrigin;
  factsAt: Date | null;
  openedAt: Date;
  firstCommisPresenceAt: Date | null;
}): Date {
  if (input.factsAt) return input.factsAt;
  if (input.origin === MatterOrigin.COMMIS_OFFICE && input.firstCommisPresenceAt) {
    return input.firstCommisPresenceAt;
  }
  return input.openedAt;
}