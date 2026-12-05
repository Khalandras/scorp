import { canViewAllMatters, isStaffMatterUser, type MatterAccessUser } from "@/lib/matter-access";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { loadPortalOrgOptions } from "@/lib/matter-portal-orgs";

/** Nombre de cartes Dossiers sur l’accueil portail (pour stagger grille). */
export async function matterPortalCardSpan(user: MatterAccessUser): Promise<number> {
  if (isStaffMatterUser(user)) return 1;
  const orgs = await loadPortalOrgOptions(await loadClientOrgContext(user.id));
  return orgs.length > 0 ? 2 : 1;
}