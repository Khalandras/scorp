import {
  OrgRole,
  OrganizationMemberStatus,
  PortalInviteKind,
  PortalInviteStatus,
  ProfileStatus,
  RequestStatus,
  SiteRole,
  type Prisma,
  scorpDb,
} from "@khalandras/db-scorp";
import { upsertOrganizationMemberInTx } from "@/lib/org/membership-service";
import {
  b2bSignerDefaultRedirect,
  b2bSignerRedirectAfterClaim,
  employerOwnerRedirectPath,
} from "@/lib/portal/fulfill-portal-invite-logic";
import {
  cabinetCredentialsErrorForUser,
  inviteKindRequiresCabinetCredentials,
} from "@/lib/portal/invite-cabinet-credentials";

type Tx = Prisma.TransactionClient;

function clientRoleRank(role: SiteRole): number {
  const order: Record<SiteRole, number> = {
    VISITOR: 0,
    CLIENT: 1,
    ASSISTANT: 2,
    MANAGER: 3,
    CEO: 4,
  };
  return order[role] ?? 0;
}

function isInviteConsumableByUser(
  invite: { status: PortalInviteStatus; reservedForUserId: string | null },
  userId: string,
): boolean {
  if (invite.status === PortalInviteStatus.ACTIVE) return true;
  if (invite.status === PortalInviteStatus.RESERVED && invite.reservedForUserId === userId) return true;
  return false;
}

async function promoteUserForPortalClient(tx: Tx, userId: string): Promise<void> {
  const user = await tx.user.findUnique({ where: { id: userId } });
  if (!user) return;
  const roleUpdate =
    clientRoleRank(user.siteRole) < clientRoleRank(SiteRole.CLIENT) ? { siteRole: SiteRole.CLIENT } : {};
  if (Object.keys(roleUpdate).length > 0) {
    await tx.user.update({ where: { id: userId }, data: roleUpdate });
  }
  await tx.userProfile.updateMany({
    where: { userId },
    data: { profileStatus: ProfileStatus.ACTIVE },
  });
}

async function claimEmployerOwnerFromInvite(
  tx: Tx,
  params: {
    inviteId: string;
    userId: string;
    employerOrgId: string;
    clientRecordId: string | null;
    pendingRequestId?: string;
  },
): Promise<void> {
  const org = await tx.employerOrganization.findUnique({
    where: { id: params.employerOrgId },
    select: { id: true, ownerUserId: true, status: true, clientRecordId: true },
  });
  if (!org || org.status !== "ACTIVE") throw new Error("org_not_found");
  if (org.ownerUserId && org.ownerUserId !== params.userId) throw new Error("org_already_owned");

  if (!org.ownerUserId) {
    const memberResult = await upsertOrganizationMemberInTx(tx, {
      organizationId: params.employerOrgId,
      userId: params.userId,
      orgRole: OrgRole.CEO,
      status: OrganizationMemberStatus.ACTIVE,
      actorUserId: params.userId,
      transferPatron: true,
      reassignContractOwnership: true,
    });
    if (memberResult.error) throw new Error(memberResult.error);
  }

  await promoteUserForPortalClient(tx, params.userId);

  const now = new Date();
  await tx.portalInvite.update({
    where: { id: params.inviteId },
    data: {
      status: PortalInviteStatus.CONSUMED,
      consumedAt: now,
      consumedByUserId: params.userId,
      reservedForUserId: null,
    },
  });

  if (params.pendingRequestId) {
    await tx.patronAttachmentRequest.update({
      where: { id: params.pendingRequestId },
      data: {
        status: RequestStatus.APPROVED,
        resolvedById: null,
        resolvedAt: now,
        resolutionNote: "Rattachement via invitation (activation automatique).",
      },
    });
  }

  await tx.moderationLog.create({
    data: {
      actorId: params.userId,
      targetUserId: params.userId,
      action: "patron_via_invite",
      payload: {
        inviteId: params.inviteId,
        employerOrgId: params.employerOrgId,
      },
    },
  });
}

export type FulfillInviteResult =
  | { kind: "client"; redirectPath: string }
  | { kind: "patron_assigned"; redirectPath: string }
  | { kind: "patron_pending"; redirectPath: string }
  | { error: string };

function parseB2bRedirectPath(invite: {
  metadataJson: Prisma.JsonValue;
  interOrgAgreementId: string | null;
}): string {
  const meta =
    invite.metadataJson && typeof invite.metadataJson === "object" && !Array.isArray(invite.metadataJson)
      ? (invite.metadataJson as { redirectPath?: string })
      : {};
  return meta.redirectPath || b2bSignerDefaultRedirect(invite.interOrgAgreementId);
}

async function fulfillEmployerOwnerInvite(
  inviteId: string,
  userId: string,
  employerOrgId: string,
  redirectPath: string,
): Promise<FulfillInviteResult> {
  const invite = await scorpDb.portalInvite.findUnique({ where: { id: inviteId } });
  if (!invite || !isInviteConsumableByUser(invite, userId)) {
    return { error: "invite_invalid" };
  }

  const org = await scorpDb.employerOrganization.findUnique({
    where: { id: employerOrgId },
    select: { id: true, ownerUserId: true, status: true, clientRecordId: true },
  });
  if (!org || org.status !== "ACTIVE") return { error: "org_not_found" };

  if (org.ownerUserId === userId) {
    const now = new Date();
    await scorpDb.portalInvite.update({
      where: { id: inviteId },
      data: {
        status: PortalInviteStatus.CONSUMED,
        consumedAt: now,
        consumedByUserId: userId,
      },
    });
    return { kind: "patron_assigned", redirectPath };
  }

  if (org.ownerUserId) return { error: "org_already_owned" };

  const pendingDuplicate = await scorpDb.patronAttachmentRequest.findFirst({
    where: {
      employerOrgId: org.id,
      requesterUserId: userId,
      status: RequestStatus.PENDING,
    },
  });

  try {
    await scorpDb.$transaction(async (tx) => {
      const fresh = await tx.portalInvite.findUnique({ where: { id: inviteId } });
      if (!fresh || !isInviteConsumableByUser(fresh, userId)) {
        throw new Error("invite_invalid");
      }
      await claimEmployerOwnerFromInvite(tx, {
        inviteId,
        userId,
        employerOrgId: org.id,
        clientRecordId: org.clientRecordId,
        pendingRequestId: pendingDuplicate?.id,
      });
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "claim_failed";
    if (msg === "org_already_owned" || msg === "org_not_found" || msg === "invite_invalid") {
      return { error: msg };
    }
    return { error: "claim_failed" };
  }

  return { kind: "patron_assigned", redirectPath };
}

async function fulfillEmployerCoOwnerInvite(
  inviteId: string,
  userId: string,
  employerOrgId: string,
  redirectPath: string,
): Promise<FulfillInviteResult> {
  const invite = await scorpDb.portalInvite.findUnique({ where: { id: inviteId } });
  if (!invite || !isInviteConsumableByUser(invite, userId)) {
    return { error: "invite_invalid" };
  }

  const org = await scorpDb.employerOrganization.findUnique({
    where: { id: employerOrgId },
    select: { id: true, ownerUserId: true, status: true },
  });
  if (!org || org.status !== "ACTIVE") return { error: "org_not_found" };
  if (!org.ownerUserId) return { error: "patron_required" };

  try {
    await scorpDb.$transaction(async (tx) => {
      const fresh = await tx.portalInvite.findUnique({ where: { id: inviteId } });
      if (!fresh || !isInviteConsumableByUser(fresh, userId)) {
        throw new Error("invite_invalid");
      }

      const memberResult = await upsertOrganizationMemberInTx(tx, {
        organizationId: employerOrgId,
        userId,
        orgRole: OrgRole.CO_OWNER,
        status: OrganizationMemberStatus.ACTIVE,
        actorUserId: userId,
        transferPatron: false,
        reassignContractOwnership: false,
      });
      if (memberResult.error) throw new Error(memberResult.error);

      await promoteUserForPortalClient(tx, userId);

      const now = new Date();
      await tx.portalInvite.update({
        where: { id: inviteId },
        data: {
          status: PortalInviteStatus.CONSUMED,
          consumedAt: now,
          consumedByUserId: userId,
          reservedForUserId: null,
        },
      });

      await tx.moderationLog.create({
        data: {
          actorId: userId,
          targetUserId: userId,
          action: "co_owner_via_invite",
          payload: { inviteId, employerOrgId },
        },
      });
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "claim_failed";
    if (msg === "invite_invalid" || msg === "org_not_found") return { error: msg };
    return { error: "claim_failed" };
  }

  const { syncOrgPortalAccessForUser } = await import("@/lib/portal/sync-org-portal-access");
  await syncOrgPortalAccessForUser(userId, { orgRole: OrgRole.CO_OWNER, becameActive: true });

  return { kind: "patron_assigned", redirectPath };
}

export async function fulfillPortalInviteForUser(
  inviteId: string,
  userId: string,
): Promise<FulfillInviteResult> {
  const invite = await scorpDb.portalInvite.findUnique({ where: { id: inviteId } });
  if (!invite || !isInviteConsumableByUser(invite, userId)) {
    return { error: "invite_invalid" };
  }
  if (invite.expiresAt.getTime() <= Date.now()) {
    await scorpDb.portalInvite.update({
      where: { id: inviteId },
      data: { status: PortalInviteStatus.EXPIRED },
    });
    return { error: "invite_expired" };
  }

  if (inviteKindRequiresCabinetCredentials(invite.kind)) {
    const user = await scorpDb.user.findUnique({
      where: { id: userId },
      select: { loginUsername: true, passwordHash: true },
    });
    if (!user) return { error: "user_not_found" };
    const credErr = cabinetCredentialsErrorForUser(user);
    if (credErr) return { error: credErr };
  }

  if (invite.kind === PortalInviteKind.MATTER_CLIENT || invite.kind === PortalInviteKind.CLIENT_RECORD) {
    return scorpDb.$transaction(async (tx) => {
      const fresh = await tx.portalInvite.findUnique({ where: { id: inviteId } });
      if (!fresh || fresh.status !== PortalInviteStatus.ACTIVE) {
        return { error: "invite_invalid" } as FulfillInviteResult;
      }

      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) return { error: "user_not_found" };

      let clientRecordId = fresh.clientRecordId;
      if (fresh.kind === PortalInviteKind.MATTER_CLIENT && fresh.matterId) {
        const matter = await tx.matter.findUnique({
          where: { id: fresh.matterId },
          select: { id: true, clientRecordId: true },
        });
        if (!matter) return { error: "matter_not_found" };
        await tx.matter.update({
          where: { id: matter.id },
          data: { clientUserId: userId },
        });
        clientRecordId = clientRecordId ?? matter.clientRecordId;
      }

      if (clientRecordId) {
        await tx.clientRecord.updateMany({
          where: { id: clientRecordId, OR: [{ linkedUserId: null }, { linkedUserId: userId }] },
          data: { linkedUserId: userId },
        });
      }

      await promoteUserForPortalClient(tx, userId);

      const now = new Date();
      await tx.portalInvite.update({
        where: { id: inviteId },
        data: {
          status: PortalInviteStatus.CONSUMED,
          consumedAt: now,
          consumedByUserId: userId,
        },
      });

      if (fresh.kind === PortalInviteKind.MATTER_CLIENT && fresh.matterId) {
        return { kind: "client", redirectPath: `/portal/matters/${fresh.matterId}` };
      }
      return { kind: "client", redirectPath: "/portal/matters" };
    });
  }

  if (invite.kind === PortalInviteKind.ORG_B2B_SIGNER) {
    if (!invite.employerOrgId) return { error: "invite_misconfigured" };
    const redirectPath = b2bSignerRedirectAfterClaim(parseB2bRedirectPath(invite));
    return fulfillEmployerOwnerInvite(inviteId, userId, invite.employerOrgId, redirectPath);
  }

  if (invite.kind === PortalInviteKind.EMPLOYER_OWNER) {
    if (!invite.employerOrgId) return { error: "invite_misconfigured" };
    const redirectPath = employerOwnerRedirectPath(invite.employerOrgId);
    return fulfillEmployerOwnerInvite(inviteId, userId, invite.employerOrgId, redirectPath);
  }

  if (invite.kind === PortalInviteKind.EMPLOYER_CO_OWNER) {
    if (!invite.employerOrgId) return { error: "invite_misconfigured" };
    const redirectPath = employerOwnerRedirectPath(invite.employerOrgId);
    return fulfillEmployerCoOwnerInvite(inviteId, userId, invite.employerOrgId, redirectPath);
  }

  return { error: "invite_kind_unknown" };
}

export async function approvePatronAttachmentRequest(
  requestId: string,
  resolverUserId: string,
  note?: string,
): Promise<{ ok: true } | { error: string }> {
  const req = await scorpDb.patronAttachmentRequest.findUnique({
    where: { id: requestId },
    include: {
      portalInvite: true,
      employerOrg: { select: { id: true, clientRecordId: true, ownerUserId: true, status: true } },
    },
  });
  if (!req || req.status !== RequestStatus.PENDING) return { error: "not_pending" };
  if (!req.employerOrg || req.employerOrg.status !== "ACTIVE") return { error: "org_invalid" };
  if (req.employerOrg.ownerUserId && req.employerOrg.ownerUserId !== req.requesterUserId) {
    return { error: "owner_taken" };
  }

  const now = new Date();
  await scorpDb.$transaction(async (tx) => {
    const memberResult = await upsertOrganizationMemberInTx(tx, {
      organizationId: req.employerOrgId,
      userId: req.requesterUserId,
      orgRole: OrgRole.CEO,
      status: OrganizationMemberStatus.ACTIVE,
      actorUserId: resolverUserId,
      transferPatron: true,
      reassignContractOwnership: true,
    });
    if (memberResult.error) throw new Error(memberResult.error);
    await promoteUserForPortalClient(tx, req.requesterUserId);

    await tx.patronAttachmentRequest.update({
      where: { id: requestId },
      data: {
        status: RequestStatus.APPROVED,
        resolvedById: resolverUserId,
        resolvedAt: now,
        resolutionNote: note?.trim() || "Rattachement validé par le cabinet.",
      },
    });

    await tx.portalInvite.update({
      where: { id: req.portalInviteId },
      data: {
        status: PortalInviteStatus.CONSUMED,
        consumedAt: now,
        consumedByUserId: req.requesterUserId,
        reservedForUserId: null,
      },
    });
  });

  return { ok: true };
}

export async function rejectPatronAttachmentRequest(
  requestId: string,
  resolverUserId: string,
  note?: string,
): Promise<{ ok: true } | { error: string }> {
  const req = await scorpDb.patronAttachmentRequest.findUnique({
    where: { id: requestId },
    include: { portalInvite: true },
  });
  if (!req || req.status !== RequestStatus.PENDING) return { error: "not_pending" };

  await scorpDb.$transaction(async (tx) => {
    await tx.patronAttachmentRequest.update({
      where: { id: requestId },
      data: {
        status: RequestStatus.REJECTED,
        resolvedById: resolverUserId,
        resolvedAt: new Date(),
        resolutionNote: note?.trim() || "Demande refusée.",
      },
    });
    if (req.portalInvite.status === PortalInviteStatus.RESERVED) {
      await tx.portalInvite.update({
        where: { id: req.portalInviteId },
        data: {
          status: PortalInviteStatus.ACTIVE,
          reservedForUserId: null,
        },
      });
    }
  });

  return { ok: true };
}