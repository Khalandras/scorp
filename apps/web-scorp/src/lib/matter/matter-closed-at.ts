import { MatterStatus } from "@khalandras/db-scorp";

/** Horodatage de clôture quand le statut passe à CLOSED ; effacé si réouverture. */
export function matterClosedAtPatchForStatusChange(
  previous: MatterStatus,
  next: MatterStatus,
  now: Date = new Date(),
): Date | null | undefined {
  if (previous === next) return undefined;
  if (previous === MatterStatus.CLOSED && next !== MatterStatus.CLOSED) return null;
  if (next === MatterStatus.CLOSED) return now;
  return undefined;
}