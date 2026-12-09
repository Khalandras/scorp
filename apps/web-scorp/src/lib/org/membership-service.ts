import {
  OrgRole,
  OrganizationMemberStatus,
  scorpDb,
  type Prisma,
} from "@khalandras/db-scorp";
import { grantsForOrgRole, mergeGrants, type OrgGrants } from "@/lib/org/grants";

export type MembershipServiceError =
  | "org_not_found"
  | "org_archived"
  | "user_banned"
  | "ceo_slot_taken"
  | "forbidden_role";

type Tx = Prisma.TransactionClient;

export type UpsertOrganizationMemberInput = {
  organizationId: string;
  userId: string;
  orgRole: OrgRole;
  status: OrganizationMemberStatus;
  customGrants?: OrgGrants;
  syncRepresentativeName?: boolean;
  actorUserId: string;
  transferPatron?: boolean;
  reassignContractOwnership?: boolean;
};

function resolveGrants(orgRole: OrgRole, customGrants?: OrgGrants): OrgGrants {
  const base = grantsForOrgRole(orgRole);
  return customGrants ? mergeGrants(base, customGrants) : base;
}

async function demoteActiveCeoToCoOwner(
  tx: Tx,
  organizationId: string,
  excludeUserId: string,
): Promise<void> {
  const ceos = await tx.organizationMember.findMany({
    where: {
      organizationId,
      orgRole: OrgRole.CEO,
      status: OrganizationMemberStatus.ACTIVE,
      userId: { not: excludeUserId },
    },
  });
  for (const row of ceos) {
    await tx.organizationMember.update({
      where: { id: row.id },
      data: {
        orgRole: OrgRole.CO_OWNER,
        grants: grantsForOrgRole(OrgRole.CO_OWNER),
        status: OrganizationMemberStatus.ACTIVE,
      },
    });
  }
}

export async function upsertOrganizationMemberInTx(
  tx: Tx,
  input: UpsertOrganizationMemberInput,
): Promise<{ error?: MembershipServiceError }> {
  const org = await tx.employerOrganization.findUnique({
    where: { id: input.organizationId },
    select: {
      id: true,
      status: true,
      ownerUserId: true,
      representativeName: true,
      clientRecordId: true,
    },
  });
  if (!org) return { error: "org_not_found" };
  if (org.status !== "ACTIVE") return { error: "org_archived" };

  const targetUser = await tx.user.findUnique({
    where: { id: input.userId },
    select: { id: true, isBanned: true, profile: { select: { displayName: true } } },
  });
  if (!targetUser || targetUser.isBanned) return { error: "user_banned" };

  const grants = resolveGrants(input.orgRole, input.customGrants);
  const isCeoActive =
    input.orgRole === OrgRole.CEO && input.status === OrganizationMemberStatus.ACTIVE;

  if (isCeoActive) {
    const slotTaken =
      org.ownerUserId != null &&
      org.ownerUserId !== input.userId &&
      !input.transferPatron;
    if (slotTaken) return { error: "ceo_slot_taken" };

    if (input.transferPatron || org.ownerUserId == null || org.ownerUserId !== input.userId) {
      await demoteActiveCeoToCoOwner(tx, input.organizationId, input.userId);
    }

    const now = new Date();
    await tx.employerOrganization.update({
      where: { id: input.organizationId },
      data: {
        ownerUserId: input.userId,
        patronAssignedAt: now,
        ...(input.syncRepresentativeName && targetUser.profile?.displayName
          ? { representativeName: targetUser.profile.displayName }
          : {}),
      },
    });

    if (org.clientRecordId) {
      await tx.clientRecord.updateMany({
        where: { id: org.clientRecordId, linkedUserId: null },
        data: { linkedUserId: input.userId },
      });
    }

    if (input.reassignContractOwnership) {
      await tx.employmentContract.updateMany({
        where: { employerOrganizationId: input.organizationId },
        data: { ownerUserId: input.userId },
      });
    }
  }

  await tx.organizationMember.upsert({
    where: {
      organizationId_userId: {
        organizationId: input.organizationId,
        userId: input.userId,
      },
    },
    create: {
      organizationId: input.organizationId,
      userId: input.userId,
      orgRole: input.orgRole,
      grants,
      status: input.status,
    },
    update: {
      orgRole: input.orgRole,
      grants,
      status: input.status,
    },
  });

  void input.actorUserId;
  return {};
}

export async function upsertOrganizationMember(
  input: UpsertOrganizationMemberInput,
): Promise<{ error?: MembershipServiceError }> {
  return scorpDb.$transaction((tx) => upsertOrganizationMemberInTx(tx, input));
}

export async function transferPatronTitulaire(input: {
  organizationId: string;
  newPatronUserId: string;
  actorUserId: string;
  reassignContractOwnership?: boolean;
  syncRepresentativeName?: boolean;
}): Promise<{ error?: MembershipServiceError }> {
  return upsertOrganizationMember({
    organizationId: input.organizationId,
    userId: input.newPatronUserId,
    orgRole: OrgRole.CEO,
    status: OrganizationMemberStatus.ACTIVE,
    actorUserId: input.actorUserId,
    transferPatron: true,
    reassignContractOwnership: input.reassignContractOwnership ?? true,
    syncRepresentativeName: input.syncRepresentativeName,
  });
}