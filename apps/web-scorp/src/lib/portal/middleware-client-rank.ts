import { MIN_CLIENT_RANK, SITE_ROLE_RANK } from "@/lib/site-role";
import { userHasActiveOrgPortalMembership } from "@/lib/portal/sync-org-portal-access";

/** Accès portail client : rôle site ou membre org dirigeant actif. */
export async function satisfiesClientPortalRank(
  siteRole: string,
  userId: string | undefined,
): Promise<boolean> {
  if ((SITE_ROLE_RANK[siteRole] ?? 0) >= MIN_CLIENT_RANK) return true;
  if (!userId) return false;
  return userHasActiveOrgPortalMembership(userId);
}