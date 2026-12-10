import { upsertOrganizationMemberInTx } from "@/lib/org/membership-service";
import { promoteClientIfNeeded } from "@/lib/portal/promote-client";
import {
  AccountClaimKind,
  AccountClaimStatus,
  MatterStatus,
  OrgRole,
  OrganizationMemberStatus,
  RequestStatus,
  SiteRole,
  scorpDb,
} from "@khalandras/db-scorp";

function normalizeCivilName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

function maskLabel(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .map((p) => (p.length <= 1 ? p : `${p[0]}${"*".repeat(Math.min(3, p.length - 1))}`))
    .join(" ");
}

function maskOrgName(name: string): string {
  if (name.length <= 4) return `${name[0]}***`;
  return `${name.slice(0, 3)}***${name.slice(-2)}`;
}

function namesMatch(a: string, b: string): boolean {
  return normalizeCivilName(a).toLowerCase() === normalizeCivilName(b).toLowerCase();
}

async function linkClientRecordToUser(clientRecordId: string, userId: string) {
  const record = await scorpDb.clientRecord.findUnique({
    where: { id: clientRecordId },
    select: { id: true, linkedUserId: true },
  });
  if (!record) return { error: "not_found" as const };
  if (record.linkedUserId && record.linkedUserId !== userId) {
    return { error: "already_linked" as const };
  }
  await scorpDb.$transaction(async (tx) => {
    await tx.clientRecord.update({
      where: { id: clientRecordId },
      data: { linkedUserId: userId },
    });
    await tx.matter.updateMany({
      where: {
        clientRecordId,
        status: MatterStatus.OPEN,
        clientUserId: null,
      },
      data: { clientUserId: userId },
    });
    await promoteClientIfNeeded(userId);
  });
  return { ok: true as const };
}

export async function tryAutoApproveClientClaim(
  requesterUserId: string,
  clientRecordId: string,
): Promise<boolean> {
  const [user, record] = await Promise.all([
    scorpDb.user.findUnique({
      where: { id: requesterUserId },
      select: { discordId: true },
    }),
    scorpDb.clientRecord.findUnique({
      where: { id: clientRecordId },
      select: { portalDiscordId: true, linkedUserId: true },
    }),
  ]);
  if (!user?.discordId || !record) return false;
  if (record.portalDiscordId && record.portalDiscordId === user.discordId) {
    return true;
  }
  if (record.linkedUserId) {
    const linked = await scorpDb.user.findUnique({
      where: { id: record.linkedUserId },
      select: { discordId: true },
    });
    if (linked?.discordId && linked.discordId === user.discordId) return true;
  }
  return false;
}

export async function searchClientRecordClaim(input: {
  matterNumber?: string;
  civilName?: string;
  clientRecordId?: string;
}) {
  const civil = input.civilName ? normalizeCivilName(input.civilName) : "";
  const matterNumber = input.matterNumber?.trim();

  if (input.clientRecordId) {
    const record = await scorpDb.clientRecord.findUnique({
      where: { id: input.clientRecordId },
      include: { _count: { select: { matters: true } } },
    });
    if (!record || (civil && !namesMatch(record.displayName, civil))) {
      return { match: null };
    }
    return {
      match: {
        clientRecordId: record.id,
        labelMasked: maskLabel(record.displayName),
        mattersCount: record._count.matters,
      },
    };
  }

  if (!matterNumber || !civil) {
    return { match: null };
  }

  const matter = await scorpDb.matter.findUnique({
    where: { number: matterNumber },
    select: { clientRecordId: true },
  });
  if (!matter?.clientRecordId) return { match: null };

  const record = await scorpDb.clientRecord.findUnique({
    where: { id: matter.clientRecordId },
    include: { _count: { select: { matters: true } } },
  });
  if (!record || !namesMatch(record.displayName, civil)) {
    return { match: null };
  }

  return {
    match: {
      clientRecordId: record.id,
      labelMasked: maskLabel(record.displayName),
      mattersCount: record._count.matters,
    },
  };
}

export async function searchEmployerOrgClaim(query: string) {
  const q = query.trim();
  if (q.length < 2) return { items: [] as { id: string; legalNameMasked: string; displayNameMasked: string }[] };

  const rows = await scorpDb.employerOrganization.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { legalName: { contains: q, mode: "insensitive" } },
        { displayName: { contains: q, mode: "insensitive" } },
      ],
    },
    take: 8,
    select: { id: true, legalName: true, displayName: true, ownerUserId: true },
  });

  return {
    items: rows.map((r) => ({
      id: r.id,
      legalNameMasked: maskOrgName(r.legalName),
      displayNameMasked: maskOrgName(r.displayName),
      hasOwner: Boolean(r.ownerUserId),
    })),
  };
}

export async function createAccountClaim(input: {
  requesterUserId: string;
  kind: AccountClaimKind;
  clientRecordId?: string;
  employerOrgId?: string;
  claimedRoleLabel?: string;
  requestedOrgRole?: OrgRole;
  identityNote: string;
}) {
  const targetId = input.kind === AccountClaimKind.CLIENT_RECORD ? input.clientRecordId : input.employerOrgId;
  if (!targetId) return { error: "invalid_target" as const };

  let requestedOrgRole: OrgRole | null = null;
  if (input.kind === AccountClaimKind.EMPLOYER_ORG && input.employerOrgId) {
    const org = await scorpDb.employerOrganization.findUnique({
      where: { id: input.employerOrgId },
      select: { ownerUserId: true, status: true },
    });
    if (!org || org.status !== "ACTIVE") return { error: "invalid_target" as const };
    requestedOrgRole = input.requestedOrgRole ?? OrgRole.CEO;
    const allowedRoles = new Set<OrgRole>([OrgRole.CEO, OrgRole.CO_OWNER, OrgRole.MANAGER]);
    if (!allowedRoles.has(requestedOrgRole)) {
      return { error: "invalid_role" as const };
    }
    if (requestedOrgRole === OrgRole.CEO && org.ownerUserId && org.ownerUserId !== input.requesterUserId) {
      return { error: "ceo_slot_taken" as const };
    }
  }

  const pending = await scorpDb.accountClaimRequest.findFirst({
    where: {
      requesterUserId: input.requesterUserId,
      kind: input.kind,
      status: AccountClaimStatus.PENDING,
      ...(input.kind === AccountClaimKind.CLIENT_RECORD
        ? { clientRecordId: targetId }
        : { employerOrgId: targetId }),
    },
  });
  if (pending) return { error: "duplicate_pending" as const };

  let autoApproved = false;
  if (input.kind === AccountClaimKind.CLIENT_RECORD) {
    autoApproved = await tryAutoApproveClientClaim(input.requesterUserId, targetId);
  }

  const claim = await scorpDb.accountClaimRequest.create({
    data: {
      kind: input.kind,
      requesterUserId: input.requesterUserId,
      clientRecordId: input.kind === AccountClaimKind.CLIENT_RECORD ? targetId : null,
      employerOrgId: input.kind === AccountClaimKind.EMPLOYER_ORG ? targetId : null,
      claimedRoleLabel: input.claimedRoleLabel?.trim() || null,
      requestedOrgRole: input.kind === AccountClaimKind.EMPLOYER_ORG ? requestedOrgRole : null,
      identityNote: input.identityNote.trim(),
      status: autoApproved ? AccountClaimStatus.APPROVED : AccountClaimStatus.PENDING,
      autoApproved,
      resolvedAt: autoApproved ? new Date() : null,
    },
  });

  if (autoApproved && input.kind === AccountClaimKind.CLIENT_RECORD) {
    await linkClientRecordToUser(targetId, input.requesterUserId);
    return { claim, autoApproved: true, nextPath: "/portal/matters" };
  }

  return { claim, autoApproved: false, nextPath: "/onboarding" };
}

export async function approveAccountClaimRequest(
  claimId: string,
  reviewerUserId: string,
  resolutionNote?: string,
) {
  const req = await scorpDb.accountClaimRequest.findUnique({ where: { id: claimId } });
  if (!req || req.status !== AccountClaimStatus.PENDING) {
    return { error: "not_pending" as const };
  }

  const reviewer = await scorpDb.user.findUnique({ where: { id: reviewerUserId } });
  if (!reviewer) return { error: "forbidden" as const };

  const { canApproveAccountClaim } = await import("@/lib/portal/claim-review-access");
  if (!(await canApproveAccountClaim(reviewer, req))) {
    return { error: "forbidden" as const };
  }

  const now = new Date();
  if (req.kind === AccountClaimKind.CLIENT_RECORD && req.clientRecordId) {
    const linked = await linkClientRecordToUser(req.clientRecordId, req.requesterUserId);
    if ("error" in linked) return linked;
  }
  if (req.kind === AccountClaimKind.EMPLOYER_ORG && req.employerOrgId) {
    const org = await scorpDb.employerOrganization.findUnique({
      where: { id: req.employerOrgId },
      select: { id: true, clientRecordId: true, ownerUserId: true, status: true },
    });
    if (!org || org.status !== "ACTIVE") return { error: "org_invalid" as const };
    const requestedRole = req.requestedOrgRole ?? OrgRole.CEO;
    if (requestedRole === OrgRole.CEO && org.ownerUserId && org.ownerUserId !== req.requesterUserId) {
      return { error: "ceo_slot_taken" as const };
    }
    await scorpDb.$transaction(async (tx) => {
      const memberResult = await upsertOrganizationMemberInTx(tx, {
        organizationId: org.id,
        userId: req.requesterUserId,
        orgRole: requestedRole,
        status: OrganizationMemberStatus.ACTIVE,
        actorUserId: reviewerUserId,
        transferPatron: requestedRole === OrgRole.CEO,
        reassignContractOwnership: false,
      });
      if (memberResult.error) throw new Error(memberResult.error);
    });
    const { syncOrgPortalAccessForUser } = await import("@/lib/portal/sync-org-portal-access");
    await syncOrgPortalAccessForUser(req.requesterUserId, {
      orgRole: requestedRole,
      becameActive: true,
    });
  }

  await scorpDb.accountClaimRequest.update({
    where: { id: claimId },
    data: {
      status: AccountClaimStatus.APPROVED,
      reviewedByUserId: reviewerUserId,
      resolvedAt: now,
      resolutionNote: resolutionNote?.trim() || "Accréditation validée par le cabinet.",
    },
  });

  await scorpDb.moderationLog.create({
    data: {
      actorId: reviewerUserId,
      targetUserId: req.requesterUserId,
      action: "account_claim_approved",
      payload: { claimId, requestedOrgRole: req.requestedOrgRole },
    },
  });

  return { ok: true as const };
}

export async function rejectAccountClaimRequest(
  claimId: string,
  reviewerUserId: string,
  resolutionNote: string,
) {
  const req = await scorpDb.accountClaimRequest.findUnique({ where: { id: claimId } });
  if (!req || req.status !== AccountClaimStatus.PENDING) {
    return { error: "not_pending" as const };
  }
  const reviewer = await scorpDb.user.findUnique({ where: { id: reviewerUserId } });
  if (!reviewer) return { error: "forbidden" as const };
  const { canApproveAccountClaim } = await import("@/lib/portal/claim-review-access");
  if (!(await canApproveAccountClaim(reviewer, req))) {
    return { error: "forbidden" as const };
  }
  await scorpDb.accountClaimRequest.update({
    where: { id: claimId },
    data: {
      status: AccountClaimStatus.REJECTED,
      reviewedByUserId: reviewerUserId,
      resolvedAt: new Date(),
      resolutionNote: resolutionNote.trim(),
    },
  });
  await scorpDb.moderationLog.create({
    data: {
      actorId: reviewerUserId,
      targetUserId: req.requesterUserId,
      action: "account_claim_rejected",
      payload: { claimId },
    },
  });
  return { ok: true as const };
}

export async function listAccountClaimsForUser(userId: string) {
  return scorpDb.accountClaimRequest.findMany({
    where: { requesterUserId: userId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

export async function countPendingAccountClaims(): Promise<number> {
  return scorpDb.accountClaimRequest.count({ where: { status: AccountClaimStatus.PENDING } });
}

export async function listPendingEmployerClaimsForOrg(orgId: string) {
  return scorpDb.accountClaimRequest.findMany({
    where: {
      status: AccountClaimStatus.PENDING,
      kind: AccountClaimKind.EMPLOYER_ORG,
      employerOrgId: orgId,
      requestedOrgRole: { in: [OrgRole.CO_OWNER, OrgRole.MANAGER] },
    },
    orderBy: { createdAt: "asc" },
    include: {
      requester: { include: { profile: true } },
    },
  });
}

export async function countPendingEmployerClaimsForOrgs(orgIds: string[]): Promise<number> {
  if (orgIds.length === 0) return 0;
  return scorpDb.accountClaimRequest.count({
    where: {
      status: AccountClaimStatus.PENDING,
      kind: AccountClaimKind.EMPLOYER_ORG,
      employerOrgId: { in: orgIds },
      requestedOrgRole: { in: [OrgRole.CO_OWNER, OrgRole.MANAGER] },
    },
  });
}

export { RequestStatus };