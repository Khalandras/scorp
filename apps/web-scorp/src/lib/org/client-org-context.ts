import type { ClientKind, OrgRole, OrganizationMemberStatus } from "@khalandras/db-scorp";
import { scorpDb } from "@khalandras/db-scorp";
import { type OrgGrants, parseOrgGrants } from "@/lib/org/grants";

export type ActiveOrgMembership = {
  organizationId: string;
  orgRole: OrgRole;
  grants: OrgGrants;
  status: OrganizationMemberStatus;
};

export type ClientOrgContext = {
  clientKind: ClientKind;
  memberships: ActiveOrgMembership[];
};

export async function loadClientOrgContext(userId: string): Promise<ClientOrgContext> {
  const [profile, memberships] = await Promise.all([
    scorpDb.userProfile.findUnique({ where: { userId }, select: { clientKind: true } }),
    scorpDb.organizationMember.findMany({
      where: { userId, status: { in: ["ACTIVE", "PENDING"] } },
      select: { organizationId: true, orgRole: true, grants: true, status: true },
    }),
  ]);

  return {
    clientKind: profile?.clientKind ?? "INDIVIDUAL",
    memberships: memberships.map((m) => ({
      organizationId: m.organizationId,
      orgRole: m.orgRole,
      grants: parseOrgGrants(m.grants),
      status: m.status,
    })),
  };
}

export function membershipForOrg(
  ctx: ClientOrgContext,
  organizationId: string,
): ActiveOrgMembership | undefined {
  return ctx.memberships.find(
    (m) => m.organizationId === organizationId && m.status === "ACTIVE",
  );
}