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

export type MatterReferenceSortRow = {
  referenceAt: string;
};

export function compareMatterReferenceDesc(
  a: MatterReferenceSortRow,
  b: MatterReferenceSortRow,
): number {
  const da = new Date(a.referenceAt).getTime();
  const db = new Date(b.referenceAt).getTime();
  if (db !== da) return db - da;
  return 0;
}