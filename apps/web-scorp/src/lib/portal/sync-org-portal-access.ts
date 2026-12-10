import { grantsForOrgRole } from "@/lib/org/grants";
import {
  ClientKind,
  OrgRole,
  OrganizationMemberStatus,
  ProfileStatus,
  SiteRole,
  scorpDb,
} from "@khalandras/db-scorp";

const ORG_PORTAL_ROLES: OrgRole[] = [OrgRole.CEO, OrgRole.CO_OWNER, OrgRole.MANAGER];

/** Membre org actif avec accès portail employeur (dirigeant / responsable). */
export async function userHasActiveOrgPortalMembership(userId: string): Promise<boolean> {
  const n = await scorpDb.organizationMember.count({
    where: {
      userId,
      status: OrganizationMemberStatus.ACTIVE,
      orgRole: { in: ORG_PORTAL_ROLES },
    },
  });
  return n > 0;
}

/**
 * Après ajout / activation d'un membre org : CLIENT + profil actif, et clientKind adapté.
 */
export async function syncOrgPortalAccessForUser(
  userId: string,
  opts?: { orgRole?: OrgRole; becameActive?: boolean },
): Promise<void> {
  const becameActive = opts?.becameActive ?? true;
  if (becameActive && opts?.orgRole && !ORG_PORTAL_ROLES.includes(opts.orgRole)) {
    return;
  }
  if (becameActive && !opts?.orgRole) {
    const has = await userHasActiveOrgPortalMembership(userId);
    if (!has) return;
  }

  const user = await scorpDb.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user || user.isBanned) return;

  if (user.siteRole === SiteRole.VISITOR) {
    await scorpDb.user.update({
      where: { id: userId },
      data: { siteRole: SiteRole.CLIENT },
    });
  }

  const profile = user.profile;
  const patch: { profileStatus?: ProfileStatus; clientKind?: ClientKind } = {
    profileStatus: ProfileStatus.ACTIVE,
  };
  if (profile && profile.clientKind === ClientKind.INDIVIDUAL) {
    patch.clientKind = ClientKind.MIXED;
  }
  await scorpDb.userProfile.updateMany({
    where: { userId },
    data: patch,
  });
}

export async function healVisitorOrgPortalAccess(userId: string): Promise<boolean> {
  const user = await scorpDb.user.findUnique({
    where: { id: userId },
    select: { siteRole: true, isBanned: true },
  });
  if (!user || user.isBanned || user.siteRole !== SiteRole.VISITOR) return false;
  if (!(await userHasActiveOrgPortalMembership(userId))) return false;
  await syncOrgPortalAccessForUser(userId, { becameActive: true });
  return true;
}

export async function resyncMemberGrantsFromRole(memberId: string): Promise<void> {
  const row = await scorpDb.organizationMember.findUnique({
    where: { id: memberId },
    select: { orgRole: true },
  });
  if (!row) return;
  await scorpDb.organizationMember.update({
    where: { id: memberId },
    data: { grants: grantsForOrgRole(row.orgRole) },
  });
}