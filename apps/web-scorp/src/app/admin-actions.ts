"use server";

import { revalidatePath } from "next/cache";
import {
  ClientKind,
  OrgRole,
  OrgServiceOfferingApprovalStatus,
  ProfileStatus,
  RequestStatus,
  SiteRole,
  scorpDb,
} from "@khalandras/db-scorp";
import { grantsForOrgRole } from "@/lib/org/grants";
import { requireStaff } from "@/lib/session";
import { rolesForStaff } from "@/lib/admin-roles";
import { approvePatronAttachmentRequest, rejectPatronAttachmentRequest } from "@/lib/portal/fulfill-portal-invite";
import { cabinetApprove, cabinetReject } from "@/lib/b2b/inter-org-agreement-workflow";

function parseRole(value: string, allowed: SiteRole[]): SiteRole | null {
  return allowed.includes(value as SiteRole) ? (value as SiteRole) : null;
}

export async function approveAccessRequestForm(formData: FormData) {
  const requestId = String(formData.get("requestId") ?? "");
  const roleGranted = String(formData.get("roleGranted") ?? "");
  const { user: actor } = await requireStaff();
  const req = await scorpDb.accessRequest.findUnique({ where: { id: requestId } });
  if (!req || req.status !== RequestStatus.PENDING) return;

  const allowed = rolesForStaff(actor.isCeo);
  const role = parseRole(roleGranted, allowed) ?? req.roleRequested;
  if (!allowed.includes(role) && role !== req.roleRequested) return;

  await scorpDb.accessRequest.update({
    where: { id: requestId },
    data: {
      status: RequestStatus.APPROVED,
      resolvedById: actor.id,
      resolvedAt: new Date(),
      resolutionNote: `Rôle accordé : ${role}`,
    },
  });
  await scorpDb.user.update({
    where: { id: req.userId },
    data: { siteRole: role },
  });
  await scorpDb.userProfile.updateMany({
    where: { userId: req.userId },
    data: { profileStatus: ProfileStatus.ACTIVE },
  });
  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      targetUserId: req.userId,
      action: "access_approved",
      payload: { requestId, role },
    },
  });
  revalidatePath("/admin/requests");
  revalidatePath("/admin");
  revalidatePath("/portal/compte");
}

export async function rejectAccessRequestForm(formData: FormData) {
  const requestId = String(formData.get("requestId") ?? "");
  const note = String(formData.get("resolutionNote") ?? "").trim() || "Refus";
  const { user: actor } = await requireStaff();
  const req = await scorpDb.accessRequest.findUnique({ where: { id: requestId } });
  if (!req || req.status !== RequestStatus.PENDING) return;

  await scorpDb.accessRequest.update({
    where: { id: requestId },
    data: {
      status: RequestStatus.REJECTED,
      resolvedById: actor.id,
      resolvedAt: new Date(),
      resolutionNote: note,
    },
  });
  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      targetUserId: req.userId,
      action: "access_rejected",
      payload: { requestId, note },
    },
  });
  revalidatePath("/admin/requests");
  revalidatePath("/admin");
  revalidatePath("/portal/compte");
}

export async function approvePatronAttachmentRequestForm(formData: FormData) {
  const requestId = String(formData.get("requestId") ?? "");
  const note = String(formData.get("resolutionNote") ?? "").trim();
  const { user: actor } = await requireStaff();
  const result = await approvePatronAttachmentRequest(requestId, actor.id, note);
  if ("error" in result) return;

  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      action: "patron_attachment_approved",
      payload: { requestId },
    },
  });
  revalidatePath("/admin/patron-requests");
  revalidatePath("/admin");
  revalidatePath("/portal/tools/contracts");
}

export async function rejectPatronAttachmentRequestForm(formData: FormData) {
  const requestId = String(formData.get("requestId") ?? "");
  const note = String(formData.get("resolutionNote") ?? "").trim() || "Refus";
  const { user: actor } = await requireStaff();
  const result = await rejectPatronAttachmentRequest(requestId, actor.id, note);
  if ("error" in result) return;

  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      action: "patron_attachment_rejected",
      payload: { requestId, note },
    },
  });
  revalidatePath("/admin/patron-requests");
  revalidatePath("/admin");
}

export async function updateUserAdmin(formData: FormData) {
  const { user: actor } = await requireStaff();
  const userId = String(formData.get("userId") ?? "");
  const target = await scorpDb.user.findUnique({ where: { id: userId }, include: { profile: true } });
  if (!target) return;

  const allowedRoles = rolesForStaff(actor.isCeo);
  const siteRoleRaw = String(formData.get("siteRole") ?? target.siteRole);
  const siteRole = parseRole(siteRoleRaw, allowedRoles);
  if (!siteRole) return;

  if (siteRole === SiteRole.CEO && !actor.isCeo) return;

  let ledgerAccess = formData.get("ledgerAccess") === "on";
  let ledgerWrite = formData.get("ledgerWrite") === "on";
  if (!actor.isCeo) {
    ledgerAccess = target.ledgerAccess;
    ledgerWrite = target.ledgerWrite;
  }
  const showOnVitrine = formData.get("showOnVitrine") === "on";
  let isBanned = formData.get("isBanned") === "on";
  let khandralasModerator = formData.get("khandralasModerator") === "on";

  if (!actor.isCeo) {
    khandralasModerator = target.khandralasModerator;
  }
  if (userId === actor.id) {
    isBanned = false;
    if (!actor.isCeo) {
      khandralasModerator = actor.khandralasModerator;
    }
  }

  const profileTitle = String(formData.get("profileTitle") ?? "").trim() || null;
  const profileDisplayName = String(formData.get("profileDisplayName") ?? "").trim();

  await scorpDb.user.update({
    where: { id: userId },
    data: {
      siteRole,
      ledgerAccess,
      ledgerWrite,
      showOnVitrine,
      isBanned,
      khandralasModerator,
    },
  });

  const clientKindRaw = String(formData.get("clientKind") ?? "").trim();
  const clientKind = Object.values(ClientKind).includes(clientKindRaw as ClientKind)
    ? (clientKindRaw as ClientKind)
    : target.profile?.clientKind ?? ClientKind.INDIVIDUAL;

  if (profileDisplayName || profileTitle !== undefined || clientKind) {
    if (target.profile) {
      await scorpDb.userProfile.update({
        where: { userId },
        data: {
          ...(profileDisplayName ? { displayName: profileDisplayName } : {}),
          title: profileTitle,
          clientKind,
        },
      });
    } else if (profileDisplayName) {
      await scorpDb.userProfile.create({
        data: {
          userId,
          displayName: profileDisplayName,
          title: profileTitle,
          profileStatus: ProfileStatus.ACTIVE,
          clientKind,
        },
      });
    }
  }

  const orgId = String(formData.get("organizationId") ?? "").trim();
  const orgRoleRaw = String(formData.get("orgRole") ?? "CEO").trim();
  const orgRole = Object.values(OrgRole).includes(orgRoleRaw as OrgRole)
    ? (orgRoleRaw as OrgRole)
    : OrgRole.CEO;

  if (orgId && (clientKind === "ORG_MEMBER" || clientKind === "MIXED")) {
    const grants = grantsForOrgRole(orgRole);
    await scorpDb.organizationMember.upsert({
      where: { organizationId_userId: { organizationId: orgId, userId } },
      create: {
        organizationId: orgId,
        userId,
        orgRole,
        grants,
        status: "ACTIVE",
      },
      update: { orgRole, grants, status: "ACTIVE" },
    });
    const { syncOrgPortalAccessForUser } = await import("@/lib/portal/sync-org-portal-access");
    await syncOrgPortalAccessForUser(userId, { orgRole, becameActive: true });
  }

  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      targetUserId: userId,
      action: "user_update",
      payload: {
        siteRole,
        ledgerAccess,
        ledgerWrite,
        showOnVitrine,
        isBanned,
        khandralasModerator,
        profileTitle,
      },
    },
  });

  revalidatePath("/admin/users");
  revalidatePath("/");
  revalidatePath("/portal");
}

/** Invitation membre org (validation staff, statut PENDING). */
export async function inviteOrganizationMemberAdmin(formData: FormData) {
  const { user: actor } = await requireStaff();
  const orgId = String(formData.get("organizationId") ?? "").trim();
  const userId = String(formData.get("userId") ?? "").trim();
  const orgRoleRaw = String(formData.get("orgRole") ?? "EMPLOYEE").trim();
  const orgRole = Object.values(OrgRole).includes(orgRoleRaw as OrgRole)
    ? (orgRoleRaw as OrgRole)
    : OrgRole.EMPLOYEE;
  if (!orgId || !userId) return;

  const grants = grantsForOrgRole(orgRole);
  await scorpDb.organizationMember.upsert({
    where: { organizationId_userId: { organizationId: orgId, userId } },
    create: {
      organizationId: orgId,
      userId,
      orgRole,
      grants,
      status: "PENDING",
    },
    update: { orgRole, grants, status: "PENDING" },
  });

  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      targetUserId: userId,
      action: "org_member_invite",
      payload: { organizationId: orgId, orgRole },
    },
  });

  revalidatePath("/admin/users");
  revalidatePath(`/portal/entreprise/${orgId}`);
}

export async function approveB2bCabinetForm(formData: FormData) {
  const agreementId = String(formData.get("agreementId") ?? "");
  const note = String(formData.get("resolutionNote") ?? "").trim();
  const { user: actor } = await requireStaff();
  try {
    await cabinetApprove(actor, agreementId, note);
  } catch {
    return;
  }
  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      action: "b2b_cabinet_approved",
      payload: { agreementId },
    },
  });
  revalidatePath("/admin/b2b-agreements");
  revalidatePath(`/portal/conventions/${agreementId}`);
}

export async function rejectB2bCabinetForm(formData: FormData) {
  const agreementId = String(formData.get("agreementId") ?? "");
  const note = String(formData.get("resolutionNote") ?? "").trim() || "Refus cabinet";
  const { user: actor } = await requireStaff();
  try {
    await cabinetReject(actor, agreementId, note);
  } catch {
    return;
  }
  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      action: "b2b_cabinet_rejected",
      payload: { agreementId, note },
    },
  });
  revalidatePath("/admin/b2b-agreements");
  revalidatePath(`/portal/conventions/${agreementId}`);
}

export async function approveOrgServiceOfferingForm(formData: FormData) {
  const offeringId = String(formData.get("offeringId") ?? "");
  const note = String(formData.get("resolutionNote") ?? "").trim();
  const { user: actor } = await requireStaff();
  const offering = await scorpDb.orgServiceOffering.findUnique({ where: { id: offeringId } });
  if (!offering || offering.approvalStatus !== OrgServiceOfferingApprovalStatus.PENDING_CABINET) return;

  await scorpDb.orgServiceOffering.update({
    where: { id: offeringId },
    data: {
      approvalStatus: OrgServiceOfferingApprovalStatus.APPROVED,
      approvedAt: new Date(),
      approvedByUserId: actor.id,
      rejectionNote: note || null,
    },
  });
  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      action: "b2b_offering_approved",
      payload: { offeringId },
    },
  });
  revalidatePath("/admin/b2b-agreements");
  revalidatePath(`/portal/tools/contracts/org/${offering.employerOrganizationId}`);
}

export async function rejectOrgServiceOfferingForm(formData: FormData) {
  const offeringId = String(formData.get("offeringId") ?? "");
  const note = String(formData.get("resolutionNote") ?? "").trim() || "Libellé refusé";
  const { user: actor } = await requireStaff();
  const offering = await scorpDb.orgServiceOffering.findUnique({ where: { id: offeringId } });
  if (!offering || offering.approvalStatus !== OrgServiceOfferingApprovalStatus.PENDING_CABINET) return;

  await scorpDb.orgServiceOffering.update({
    where: { id: offeringId },
    data: {
      approvalStatus: OrgServiceOfferingApprovalStatus.REJECTED,
      rejectionNote: note,
      approvedAt: null,
      approvedByUserId: null,
    },
  });
  await scorpDb.moderationLog.create({
    data: {
      actorId: actor.id,
      action: "b2b_offering_rejected",
      payload: { offeringId, note },
    },
  });
  revalidatePath("/admin/b2b-agreements");
  revalidatePath(`/portal/tools/contracts/org/${offering.employerOrganizationId}`);
}
