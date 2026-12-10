import type { AdminUserRow } from "@/components/admin/UsersAdminWorkspace";
import { UsersAdminWorkspace } from "@/components/admin/UsersAdminWorkspace";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { rolesForStaff } from "@/lib/admin-roles";
import { requireStaff } from "@/lib/session";
import { OrgRole, scorpDb } from "@khalandras/db-scorp";

export default async function AdminUsersPage() {
  const { user: actor } = await requireStaff();
  const assignable = rolesForStaff(actor.isCeo);

  const [organizations, users] = await Promise.all([
    scorpDb.employerOrganization.findMany({
      where: { status: "ACTIVE" },
      orderBy: { displayName: "asc" },
      select: { id: true, displayName: true },
    }),
    scorpDb.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { profile: true },
    }),
  ]);

  const userIds = users.map((u) => u.id);

  const [ownedOrgs, memberLinks] = await Promise.all([
    scorpDb.employerOrganization.findMany({
      where: { ownerUserId: { in: userIds } },
      select: { id: true, displayName: true, ownerUserId: true },
    }),
    scorpDb.organizationMember.findMany({
      where: {
        userId: { in: userIds },
        orgRole: { in: [OrgRole.CEO, OrgRole.CO_OWNER] },
      },
      select: {
        userId: true,
        organization: { select: { displayName: true } },
      },
    }),
  ]);

  const orgNamesByUser = new Map<string, Set<string>>();
  for (const o of ownedOrgs) {
    if (!o.ownerUserId) continue;
    const set = orgNamesByUser.get(o.ownerUserId) ?? new Set();
    set.add(o.displayName);
    orgNamesByUser.set(o.ownerUserId, set);
  }
  for (const m of memberLinks) {
    const set = orgNamesByUser.get(m.userId) ?? new Set();
    set.add(m.organization.displayName);
    orgNamesByUser.set(m.userId, set);
  }

  const rows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    discordUsername: u.discordUsername,
    createdAt: u.createdAt.toISOString(),
    siteRole: u.siteRole,
    isCeo: u.isCeo,
    isBanned: u.isBanned,
    ledgerAccess: u.ledgerAccess,
    ledgerWrite: u.ledgerWrite,
    showOnVitrine: u.showOnVitrine,
    khandralasModerator: u.khandralasModerator,
    profileDisplayName: u.profile?.displayName ?? "",
    profileTitle: u.profile?.title ?? "",
    clientKind: u.profile?.clientKind ?? "INDIVIDUAL",
    linkedOrgNames: [...(orgNamesByUser.get(u.id) ?? [])],
  }));

  return (
    <PortalPageFrame title="Comptes" kicker="Administration">
      <p className="text-sm text-[var(--scorp-muted)]">
        {rows.length} comptes chargés (max. 200). Filtre local et tiroir de configuration.
      </p>
      <UsersAdminWorkspace
        users={rows}
        organizations={organizations}
        assignableRoles={assignable}
        actorIsCeo={actor.isCeo}
        actorId={actor.id}
      />
    </PortalPageFrame>
  );
}