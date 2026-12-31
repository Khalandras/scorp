"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import {
  AssignmentRole,
  MatterOrigin,
  MatterStatus,
  ProfileStatus,
  RequestStatus,
  SiteRole,
  scorpDb,
} from "@khalandras/db-scorp";
import {
  assertClientRecordAccess,
  assertMatterAccess,
  canManageAssignments,
  canViewAllMatters,
} from "@/lib/matter-access";
import { requireStaff, requireUser, requireMinRole, hasMinRole } from "@/lib/session";
import { analyzePoliceReportV1 } from "@/lib/legal/report-analyzer-v1";
import { computeSentenceEstimate } from "@/lib/legal/sentence-engine";
import { clearLedgerGateCookieOptions, ledgerGateCookieOptions } from "@/lib/ledger-gate";
import { resolveCommisPresenceLocation } from "@/lib/commis/commis-defaults";
import { normalizePlate } from "@/lib/utils";
import { allocateMatterNumber, isValidMatterNumber } from "@/lib/matter/allocate-matter-number";
import { formatPersonName } from "@/lib/client-record";
import { defaultMatterCorpusKey, isLegalCorpusKey } from "@/lib/legal/legal-corpus";
import {
  inferEventTypeFromLegacyLabel,
  matterEventLabel,
} from "@/lib/matter/matter-event-types";
import type { MatterEventType } from "@khalandras/db-scorp";
import { saveScorpBinary } from "@/lib/storage/scorp-storage";
import {
  allowedLinkKinds,
  matterAndEntity,
  orderedForMemberOf,
  orderedForOwns,
  sightingIdsFromPair,
} from "@/lib/ledger/ledger-link-rules";
import { upsertLedgerEdge } from "@/lib/ledger/ledger-edge-upsert";
import { nodeId, parseNodeId, type LedgerLinkKind, type LedgerNodeKind } from "@/lib/ledger/ledger-graph";

export type LedgerActionResult = {
  ok: boolean;
  error?: string;
  focusNodeId?: string;
};

export async function submitAccessRequest(formData: FormData) {
  const { user } = await requireUser();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const motive = String(formData.get("motive") ?? "").trim();
  const roleRequested = String(formData.get("roleRequested") ?? "CLIENT") as SiteRole;
  if (!displayName || !motive) {
    return;
  }
  await scorpDb.userProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, displayName, profileStatus: ProfileStatus.NEEDS_REVIEW },
    update: { displayName, profileStatus: ProfileStatus.NEEDS_REVIEW },
  });
  const pending = await scorpDb.accessRequest.findFirst({
    where: { userId: user.id, status: RequestStatus.PENDING },
  });
  if (pending) {
    await scorpDb.accessRequest.update({
      where: { id: pending.id },
      data: { motive, roleRequested },
    });
  } else {
    await scorpDb.accessRequest.create({
      data: {
        userId: user.id,
        roleRequested,
        motive,
        status: RequestStatus.PENDING,
      },
    });
  }
  const { createPortalInboxThread } = await import("@/lib/inbox/inbox-service");
  await createPortalInboxThread({
    title: "Demande d'accréditation portail",
    subjectKind: "GENERAL",
    message: `Rôle demandé : ${roleRequested}\n\n${motive}`,
    author: user,
  }).catch(() => null);
  revalidatePath("/onboarding");
  revalidatePath("/portal/compte");
}

export async function resolveAccessRequest(
  requestId: string,
  approved: boolean,
  role?: SiteRole,
) {
  const { user } = await requireStaff();
  const req = await scorpDb.accessRequest.findUnique({ where: { id: requestId } });
  if (!req || req.status !== RequestStatus.PENDING) return;
  await scorpDb.accessRequest.update({
    where: { id: requestId },
    data: {
      status: approved ? RequestStatus.APPROVED : RequestStatus.REJECTED,
      resolvedById: user.id,
      resolvedAt: new Date(),
      resolutionNote: approved ? `Rôle : ${role ?? req.roleRequested}` : "Refus",
    },
  });
  if (approved) {
    await scorpDb.user.update({
      where: { id: req.userId },
      data: {
        siteRole: role ?? req.roleRequested,
      },
    });
    await scorpDb.userProfile.updateMany({
      where: { userId: req.userId },
      data: { profileStatus: ProfileStatus.ACTIVE },
    });
  }
  await scorpDb.moderationLog.create({
    data: {
      actorId: user.id,
      targetUserId: req.userId,
      action: approved ? "access_approved" : "access_rejected",
      payload: { requestId },
    },
  });
  revalidatePath("/admin/requests");
}

export async function updateUserFlags(
  userId: string,
  data: {
    siteRole?: SiteRole;
    ledgerAccess?: boolean;
    ledgerWrite?: boolean;
    khandralasModerator?: boolean;
    showOnVitrine?: boolean;
  },
) {
  const { user } = await requireStaff();
  const target = await scorpDb.user.findUnique({ where: { id: userId } });
  if (!target) return;
  const patch = { ...data };
  if (!user.isCeo) {
    delete patch.ledgerAccess;
    delete patch.ledgerWrite;
  }
  await scorpDb.user.update({ where: { id: userId }, data: patch });
  await scorpDb.moderationLog.create({
    data: { actorId: user.id, targetUserId: userId, action: "user_update", payload: data },
  });
  revalidatePath("/admin/users");
  if (data.showOnVitrine !== undefined) {
    revalidatePath("/");
  }
}

export async function toggleShowOnVitrine(userId: string) {
  const { user } = await requireStaff();
  const target = await scorpDb.user.findUnique({ where: { id: userId } });
  if (!target) return;
  await scorpDb.user.update({
    where: { id: userId },
    data: { showOnVitrine: !target.showOnVitrine },
  });
  await scorpDb.moderationLog.create({
    data: {
      actorId: user.id,
      targetUserId: userId,
      action: "user_update",
      payload: { showOnVitrine: !target.showOnVitrine },
    },
  });
  revalidatePath("/admin/users");
  revalidatePath("/");
}

export async function approveAccessRequest(requestId: string) {
  await requireStaff();
  const req = await scorpDb.accessRequest.findUnique({ where: { id: requestId } });
  if (!req || req.status !== RequestStatus.PENDING) return;
  await resolveAccessRequest(requestId, true, req.roleRequested);
}

export async function rejectAccessRequest(requestId: string) {
  await requireStaff();
  await resolveAccessRequest(requestId, false);
}

export async function createMatter(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "PENAL");
  const displayName = String(formData.get("displayName") ?? title).trim();
  if (!displayName) return;
  const hidden = new FormData();
  hidden.set("displayName", displayName);
  hidden.set("title", title || displayName);
  hidden.set("type", type);
  hidden.set("origin", MatterOrigin.OTHER);
  await createMatterWithClient(hidden);
}

export async function searchClients(query: string) {
  await requireMinRole(SiteRole.ASSISTANT);
  const q = query.trim();
  if (q.length < 2) return [];
  return scorpDb.clientRecord.findMany({
    where: {
      OR: [
        { displayName: { contains: q, mode: "insensitive" } },
        { aliases: { has: q } },
      ],
    },
    orderBy: { updatedAt: "desc" },
    take: 10,
    select: { id: true, displayName: true, linkedUserId: true },
  });
}

export async function findSimilarClients(displayName: string) {
  await requireMinRole(SiteRole.ASSISTANT);
  const name = displayName.trim();
  if (name.length < 2) return [];
  return scorpDb.clientRecord.findMany({
    where: { displayName: { equals: name, mode: "insensitive" } },
    take: 5,
    select: { id: true, displayName: true },
  });
}

function commisDefaultTitle(displayName: string, at: Date) {
  const day = at.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
  return `Commis · ${displayName} · ${day}`;
}

function parseFormDateTime(raw: string, fallback: Date): Date {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

async function resolveLeadUserId(formData: FormData, currentUserId: string): Promise<string> {
  const raw = String(formData.get("leadUserId") ?? "").trim();
  if (!raw) return currentUserId;
  const target = await scorpDb.user.findUnique({
    where: { id: raw },
    select: { id: true, siteRole: true, isBanned: true },
  });
  if (!target || target.isBanned) return currentUserId;
  if (
    target.siteRole === SiteRole.ASSISTANT ||
    target.siteRole === SiteRole.MANAGER ||
    target.siteRole === SiteRole.CEO
  ) {
    return target.id;
  }
  return currentUserId;
}

export async function createMatterCommisOffice(formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  const displayNameRaw = String(formData.get("displayName") ?? "").trim();
  const clientRecordIdFromForm = String(formData.get("clientRecordId") ?? "").trim();
  if (!displayNameRaw && !clientRecordIdFromForm) return;

  const leadUserId = await resolveLeadUserId(formData, user.id);
  const interventionAt = parseFormDateTime(String(formData.get("interventionAt") ?? ""), new Date());
  let displayName = displayNameRaw ? formatPersonName(displayNameRaw) : "";
  if (!displayName && clientRecordIdFromForm) {
    const rec = await scorpDb.clientRecord.findUnique({
      where: { id: clientRecordIdFromForm },
      select: { displayName: true },
    });
    displayName = rec?.displayName ?? "";
  }
  const title =
    String(formData.get("title") ?? "").trim() ||
    (displayName ? commisDefaultTitle(displayName, interventionAt) : "Commis d'office");
  const type = String(formData.get("type") ?? "PENAL") as "PENAL" | "AFFAIRES" | "CONSEIL";
  const procedureHint = String(formData.get("procedureHint") ?? "").trim() || null;
  const place = String(formData.get("place") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const descParts = [procedureHint, place, note].filter(Boolean);
  const description = descParts.length ? descParts.join(" · ") : null;
  const presencePlace = resolveCommisPresenceLocation(place);
  const presenceStartedAt = interventionAt;

  const matter = await scorpDb.$transaction(async (tx) => {
    let recordId = clientRecordIdFromForm;
    if (!recordId) {
      if (displayName) {
        const dup = await tx.clientRecord.findFirst({
          where: { displayName: { equals: displayName, mode: "insensitive" } },
        });
        if (dup) recordId = dup.id;
      }
      if (!recordId) {
      const clientRecord = await tx.clientRecord.create({
        data: {
          displayName,
          createdById: user.id,
        },
      });
      recordId = clientRecord.id;
      }
    } else {
      const existing = await tx.clientRecord.findUnique({ where: { id: recordId } });
      if (existing && displayName) {
        await tx.clientRecord.update({
          where: { id: recordId },
          data: { displayName },
        });
      }
    }
    const created = await tx.matter.create({
      data: {
        number: await allocateMatterNumber(tx, interventionAt),
        title,
        type,
        clientRecordId: recordId,
        origin: MatterOrigin.COMMIS_OFFICE,
        status: MatterStatus.OPEN,
        procedureHint,
        openedAt: interventionAt,
        factsAt: interventionAt,
        legalCorpusKey: defaultMatterCorpusKey(),
      },
    });
    await tx.matterAssignment.create({
      data: {
        matterId: created.id,
        userId: leadUserId,
        role: AssignmentRole.LEAD,
        assignedById: user.id,
      },
    });
  const cabinetLabel = matterEventLabel("CABINET_TAKEN");
    await tx.matterEvent.create({
      data: {
        matterId: created.id,
        eventType: "CABINET_TAKEN",
        label: cabinetLabel,
        description,
        occurredAt: presenceStartedAt,
        createdById: user.id,
      },
    });
    const hint = procedureHint?.toLowerCase() ?? "";
    if (/interrogatoire|audition.*proc|procureur/i.test(hint)) {
      await tx.matterEvent.create({
        data: {
          matterId: created.id,
          eventType: "PROC_INTERROGATION",
          label: matterEventLabel("PROC_INTERROGATION"),
          occurredAt: presenceStartedAt,
          createdById: user.id,
        },
      });
    }
    await tx.commisPresence.create({
      data: {
        matterId: created.id,
        lawyerUserId: leadUserId,
        startedAt: presenceStartedAt,
        location: presencePlace.location,
        unitOrAgency: presencePlace.unitOrAgency,
        actComparution: true,
        createdByUserId: user.id,
      },
    });
    return created;
  });

  revalidatePath("/portal/matters");
  redirect(`/portal/matters/${matter.id}?tab=presences&presence=1`);
}

export async function createMatterWithClient(formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  const clientRecordId = String(formData.get("clientRecordId") ?? "").trim();
  const newDisplayName = String(formData.get("displayName") ?? "").trim();
  const forceNew = formData.get("forceNewClient") === "on";
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "PENAL") as "PENAL" | "AFFAIRES" | "CONSEIL";
  const originRaw = String(formData.get("origin") ?? MatterOrigin.RETAINER);
  const origin = Object.values(MatterOrigin).includes(originRaw as MatterOrigin)
    ? (originRaw as MatterOrigin)
    : MatterOrigin.RETAINER;

  if (!clientRecordId && !newDisplayName) return;

  const leadUserId = await resolveLeadUserId(formData, user.id);

  const matter = await scorpDb.$transaction(async (tx) => {
    let recordId = clientRecordId;
    if (!recordId) {
      if (!forceNew) {
        const dup = await tx.clientRecord.findFirst({
          where: { displayName: { equals: newDisplayName, mode: "insensitive" } },
        });
        if (dup) recordId = dup.id;
      }
      if (!recordId) {
        const created = await tx.clientRecord.create({
          data: {
            displayName: formatPersonName(newDisplayName),
            createdById: user.id,
          },
        });
        recordId = created.id;
      }
    }

    const client = await tx.clientRecord.findUnique({ where: { id: recordId } });
    if (!client) return null;

    const openedAtRaw = String(formData.get("openedAt") ?? "").trim();
    const openedAt = openedAtRaw ? parseFormDateTime(openedAtRaw, new Date()) : new Date();

    const finalTitle = title || newDisplayName || client.displayName || "Dossier";

    const organizationId = String(formData.get("organizationId") ?? "").trim() || null;
    const visibilityRaw = String(formData.get("visibility") ?? "PERSONAL");
    const visibility =
      organizationId &&
      ["PERSONAL", "ORG_RESTRICTED", "ORG_BROAD", "STAFF_ONLY"].includes(visibilityRaw)
        ? (visibilityRaw as "PERSONAL" | "ORG_RESTRICTED" | "ORG_BROAD" | "STAFF_ONLY")
        : "PERSONAL";

    const created = await tx.matter.create({
      data: {
        number: await allocateMatterNumber(tx, openedAt),
        title: finalTitle,
        type,
        clientRecordId: recordId,
        clientUserId: client.linkedUserId,
        organizationId,
        visibility: organizationId ? visibility : "PERSONAL",
        origin,
        status: MatterStatus.OPEN,
        openedAt,
        legalCorpusKey: defaultMatterCorpusKey(),
      },
    });

    await tx.matterAssignment.create({
      data: {
        matterId: created.id,
        userId: leadUserId,
        role: AssignmentRole.LEAD,
        assignedById: user.id,
      },
    });

    await tx.matterEvent.create({
      data: {
        matterId: created.id,
        eventType: "CABINET_TAKEN",
        label: matterEventLabel("CABINET_TAKEN"),
        description: "Ouverture du dossier",
        occurredAt: openedAt,
        createdById: user.id,
      },
    });

    return created;
  });

  if (!matter) return;
  revalidatePath("/portal/matters");
  redirect(`/portal/matters/${matter.id}`);
}

export async function updateMatterMeta(matterId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);

  const existing = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: {
      openedAt: true,
      title: true,
      titleLocked: true,
      factsAt: true,
      number: true,
      status: true,
      closedAt: true,
    },
  });
  if (!existing) return;

  const title = String(formData.get("title") ?? "").trim();
  const numberRaw = String(formData.get("number") ?? "").trim();
  const statusRaw = String(formData.get("status") ?? "");
  const procedureHint = String(formData.get("procedureHint") ?? "").trim() || null;
  const deadlineRaw = String(formData.get("nextDeadlineAt") ?? "").trim();
  const nextDeadlineAt = deadlineRaw ? new Date(deadlineRaw) : null;
  const openedRaw = String(formData.get("openedAt") ?? "").trim();
  const openedAt = openedRaw ? new Date(openedRaw) : existing.openedAt;
  const titleLocked = formData.get("titleLocked") === "on";
  const factsRaw = String(formData.get("factsAt") ?? "").trim();
  const factsAt = factsRaw ? new Date(factsRaw) : null;

  const corpusRaw = String(formData.get("legalCorpusKey") ?? "").trim();

  const data: {
    title?: string;
    number?: string;
    status?: MatterStatus;
    procedureHint?: string | null;
    nextDeadlineAt?: Date | null;
    openedAt?: Date;
    titleLocked?: boolean;
    factsAt?: Date | null;
    legalCorpusKey?: string | null;
    closedAt?: Date | null;
  } = { procedureHint, nextDeadlineAt, titleLocked };

  if (corpusRaw === "") {
    data.legalCorpusKey = null;
  } else if (isLegalCorpusKey(corpusRaw)) {
    data.legalCorpusKey = corpusRaw;
  }

  if (title) data.title = title;
  if (numberRaw && hasMinRole(user.siteRole, SiteRole.MANAGER)) {
    if (!isValidMatterNumber(numberRaw)) return;
    const clash = await scorpDb.matter.findFirst({
      where: { number: numberRaw, NOT: { id: matterId } },
      select: { id: true },
    });
    if (!clash) data.number = numberRaw;
  }
  let nextStatus = existing.status;
  if (Object.values(MatterStatus).includes(statusRaw as MatterStatus)) {
    data.status = statusRaw as MatterStatus;
    nextStatus = statusRaw as MatterStatus;
  }

  const { matterClosedAtPatchForStatusChange } = await import("@/lib/matter/matter-closed-at");
  const closedAtPatch = matterClosedAtPatchForStatusChange(existing.status, nextStatus);
  if (closedAtPatch !== undefined) {
    data.closedAt = closedAtPatch;
  } else if (nextStatus === MatterStatus.CLOSED && !existing.closedAt) {
    data.closedAt = new Date();
  }
  if (openedRaw && !Number.isNaN(openedAt.getTime())) {
    data.openedAt = openedAt;
  }
  if (factsRaw && factsAt && !Number.isNaN(factsAt.getTime())) {
    data.factsAt = factsAt;
  } else if (factsRaw === "") {
    data.factsAt = null;
  }

  const deltaMs =
    data.openedAt && data.openedAt.getTime() !== existing.openedAt.getTime()
      ? data.openedAt.getTime() - existing.openedAt.getTime()
      : 0;

  if (deltaMs !== 0 && data.openedAt) {
    const { shiftCommisPresencesForOpenedAtDelta } = await import("@/lib/commis/shift-commis-for-opened-at");
    const { revalidateCommisSurfaces } = await import("@/lib/commis/commis-revalidate");
    const { shifted } = await shiftCommisPresencesForOpenedAtDelta(matterId, deltaMs);
    await scorpDb.matterEvent.create({
      data: {
        matterId,
        occurredAt: new Date(),
        eventType: "PROCEDURE_ADVANCED",
        label: matterEventLabel("PROCEDURE_ADVANCED"),
        description: `Date d'ouverture ajustée · ${existing.openedAt.toISOString()} → ${data.openedAt.toISOString()}${shifted ? ` · ${shifted} présence(s) commis recalée(s)` : ""}`,
        createdById: user.id,
      },
    });
    revalidateCommisSurfaces();
  }

  await scorpDb.matter.update({ where: { id: matterId }, data });
  if (!titleLocked) {
    const { refreshMatterTitleIfAuto } = await import("@/lib/matter/refresh-matter-title");
    await refreshMatterTitleIfAuto(matterId);
  }

  revalidatePath(`/portal/matters/${matterId}`);
  revalidatePath("/portal/matters");
  revalidatePath("/portal/tools/commis-bordereau");
}

export async function assignMatterUser(matterId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  if (!canManageAssignments(user)) return;
  await assertMatterAccess(user, matterId);

  const userId = String(formData.get("userId") ?? "").trim();
  const roleRaw = String(formData.get("role") ?? AssignmentRole.ASSOCIATE);
  const role = Object.values(AssignmentRole).includes(roleRaw as AssignmentRole)
    ? (roleRaw as AssignmentRole)
    : AssignmentRole.ASSOCIATE;

  if (!userId) return;

  if (role === AssignmentRole.LEAD) {
    await scorpDb.matterAssignment.deleteMany({
      where: { matterId, role: AssignmentRole.LEAD },
    });
  }

  await scorpDb.matterAssignment.upsert({
    where: { matterId_userId: { matterId, userId } },
    create: {
      matterId,
      userId,
      role,
      assignedById: user.id,
    },
    update: { role, assignedById: user.id },
  });

  revalidatePath(`/portal/matters/${matterId}`);
}

export async function removeMatterAssignment(matterId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  if (!canManageAssignments(user)) return;
  await assertMatterAccess(user, matterId);

  const assignmentId = String(formData.get("assignmentId") ?? "").trim();
  if (!assignmentId) return;

  const row = await scorpDb.matterAssignment.findFirst({
    where: { id: assignmentId, matterId },
  });
  if (!row) return;
  if (row.role === AssignmentRole.LEAD) {
    const leadCount = await scorpDb.matterAssignment.count({
      where: { matterId, role: AssignmentRole.LEAD },
    });
    if (leadCount <= 1) return;
  }

  await scorpDb.matterAssignment.delete({ where: { id: assignmentId } });
  revalidatePath(`/portal/matters/${matterId}`);
}

export async function updateClientRecord(clientRecordId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertClientRecordAccess(user, clientRecordId);

  const displayName = String(formData.get("displayName") ?? "").trim();
  const phoneRp = String(formData.get("phoneRp") ?? "").trim() || null;
  const notesRaw = String(formData.get("notes") ?? "").trim();
  const notes = canViewAllMatters(user) ? notesRaw || null : undefined;
  const portalDiscordRaw = String(formData.get("portalDiscordId") ?? "").trim();
  const portalDiscordId =
    canViewAllMatters(user) && portalDiscordRaw
      ? portalDiscordRaw
      : canViewAllMatters(user)
        ? null
        : undefined;

  await scorpDb.clientRecord.update({
    where: { id: clientRecordId },
    data: {
      ...(displayName ? { displayName } : {}),
      phoneRp,
      ...(notes !== undefined ? { notes } : {}),
      ...(portalDiscordId !== undefined ? { portalDiscordId } : {}),
    },
  });

  revalidatePath(`/portal/clients/${clientRecordId}`);
  revalidatePath("/portal/matters");
}

export async function linkClientToUser(clientRecordId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.MANAGER);
  const linkedUserId = String(formData.get("linkedUserId") ?? "").trim() || null;

  await scorpDb.$transaction(async (tx) => {
    await tx.clientRecord.update({
      where: { id: clientRecordId },
      data: { linkedUserId },
    });
    if (linkedUserId) {
      await tx.matter.updateMany({
        where: { clientRecordId },
        data: { clientUserId: linkedUserId },
      });
    }
  });

  revalidatePath(`/portal/clients/${clientRecordId}`);
  revalidatePath("/portal/matters");
}

export async function addPoliceReport(matterId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);
  const rawText = String(formData.get("rawText") ?? "").trim();
  const title = String(formData.get("title") ?? "Procès-verbal").trim();
  if (!rawText) return;
  const report = await scorpDb.policeReport.create({
    data: {
      matterId,
      title,
      rawText,
      unit: String(formData.get("unit") ?? "") || null,
      author: String(formData.get("author") ?? "") || null,
      createdById: user.id,
    },
  });
  const structured = analyzePoliceReportV1(rawText);
  await scorpDb.reportAnalysis.create({
    data: {
      reportId: report.id,
      structured,
    },
  });
  revalidatePath(`/portal/matters/${matterId}`);
}

export async function uploadPoliceReportEvidence(matterId: string, reportId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return;
  const { PoliceReportEvidenceSide } = await import("@khalandras/db-scorp");
  const sideRaw = String(formData.get("side") ?? "CHARGE");
  const side =
    sideRaw === "DEFENSE" ? PoliceReportEvidenceSide.DEFENSE : PoliceReportEvidenceSide.CHARGE;
  const caption = String(formData.get("caption") ?? "").trim() || null;
  const report = await scorpDb.policeReport.findFirst({
    where: { id: reportId, matterId },
    select: { id: true },
  });
  if (!report) return;
  const { validateMatterEvidenceImage } = await import("@/lib/inbox/attachments");
  const validationErr = validateMatterEvidenceImage(file);
  if (validationErr) throw new Error(validationErr);
  const mime = file.type || "image/jpeg";
  const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  const { randomUUID } = await import("node:crypto");
  const rel = `matters/${matterId}/evidence/${randomUUID()}.${ext}`;
  const { saveScorpBinaryAtKey } = await import("@/lib/storage/scorp-storage");
  const buf = Buffer.from(await file.arrayBuffer());
  await saveScorpBinaryAtKey(rel, mime, buf);
  await scorpDb.policeReportAttachment.create({
    data: {
      reportId,
      matterId,
      side,
      storageKey: rel,
      caption,
      createdById: user.id,
    },
  });
  revalidatePath(`/portal/matters/${matterId}`);
}

/** @deprecated Ancien barème seed Prisma. Utiliser `/api/portal/sentence/simulations`. */
export async function runSentenceEvaluation(matterId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);
  const offenseIds = formData.getAll("offenseIds") as string[];
  const inputs = {
    isMinor: formData.get("isMinor") === "on",
    recidivism: formData.get("recidivism") === "on",
    attemptOrComplicity: formData.get("attemptOrComplicity") === "on",
    offenseIds,
  };
  const offenses = await scorpDb.offense.findMany({
    where: { id: { in: offenseIds } },
    include: { rules: true },
  });
  const output = computeSentenceEstimate(offenses, inputs);
  const evaluation = await scorpDb.sentenceEvaluation.create({
    data: {
      matterId,
      createdById: user.id,
      inputs,
      output,
      publishedToClient: false,
    },
  });
  revalidatePath(`/portal/matters/${matterId}`);
}

export async function publishEvaluation(evaluationId: string) {
  const { user } = await requireMinRole(SiteRole.MANAGER);
  const ev = await scorpDb.sentenceEvaluation.findUnique({
    where: { id: evaluationId },
    select: { matterId: true },
  });
  if (!ev) return;
  await assertMatterAccess(user, ev.matterId);
  await scorpDb.sentenceEvaluation.update({
    where: { id: evaluationId },
    data: { publishedToClient: true },
  });
  revalidatePath(`/portal/matters/${ev.matterId}`);
}

export type LedgerUnlockFormState = { ok?: true; error?: "key" | "config" } | null;

export async function unlockLedgerGate(
  _prev: LedgerUnlockFormState,
  formData: FormData,
): Promise<LedgerUnlockFormState> {
  const { user } = await requireUser();
  if (!user.ledgerAccess) {
    redirect("/portal");
  }
  const key = String(formData.get("key") ?? "");
  const expected = process.env.LEDGER_GATE_SECRET ?? "";
  if (!expected) {
    return { error: "config" };
  }
  if (key !== expected) {
    return { error: "key" };
  }
  const jar = await cookies();
  jar.set(ledgerGateCookieOptions());
  await scorpDb.user.update({
    where: { id: user.id },
    data: { ledgerUnlockedAt: new Date() },
  });
  return { ok: true };
}

export async function lockLedgerGate() {
  const { user } = await requireUser();
  if (!user.ledgerAccess) {
    redirect("/portal");
  }
  const jar = await cookies();
  jar.set(clearLedgerGateCookieOptions());
  redirect("/portal");
}

export async function searchLedger(query: string) {
  await requireMinRole(SiteRole.ASSISTANT);
  const q = query.trim();
  if (!q) return { vehicles: [], persons: [] };
  const plate = normalizePlate(q);
  const vehicles = await scorpDb.ledgerVehicle.findMany({
    where: {
      OR: [{ plateNormalized: { contains: plate } }, { plateDisplay: { contains: q, mode: "insensitive" } }],
    },
    take: 20,
    include: { owner: true },
  });
  const persons = await scorpDb.ledgerPerson.findMany({
    where: {
      OR: [
        { displayName: { contains: q, mode: "insensitive" } },
        { aliases: { has: q } },
      ],
    },
    take: 20,
  });
  return { vehicles, persons };
}

export async function upsertVehicle(formData: FormData): Promise<LedgerActionResult> {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return { ok: false, error: "Lecture seule" };
  const plate = String(formData.get("plate") ?? "");
  const normalized = normalizePlate(plate);
  if (!normalized) return { ok: false, error: "Plaque invalide" };
  const vehicle = await scorpDb.ledgerVehicle.upsert({
    where: { plateNormalized: normalized },
    create: {
      plateNormalized: normalized,
      plateDisplay: plate.trim().toUpperCase(),
      model: String(formData.get("model") ?? "") || null,
      color: String(formData.get("color") ?? "") || null,
    },
    update: {
      plateDisplay: plate.trim().toUpperCase(),
      model: String(formData.get("model") ?? "") || null,
      color: String(formData.get("color") ?? "") || null,
    },
  });
  revalidatePath("/ledger");
  revalidatePath(`/ledger/vehicles/${vehicle.id}`);
  return { ok: true, focusNodeId: nodeId("vehicle", vehicle.id) };
}

export async function uploadLedgerAttachment(formData: FormData) {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return;
  const parentType = String(formData.get("parentType") ?? "");
  const parentId = String(formData.get("parentId") ?? "");
  const file = formData.get("file");
  if (!parentType || !parentId || !(file instanceof File) || file.size === 0) return;
  const mime = file.type || "application/octet-stream";
  const buf = Buffer.from(await file.arrayBuffer());
  const storageKey = await saveScorpBinary(parentType, parentId, mime, buf);
  await scorpDb.attachment.create({
    data: {
      storageKey,
      mimeType: mime,
      parentType,
      parentId,
      uploadedById: user.id,
    },
  });
  revalidatePath(`/ledger/vehicles/${parentId}`);
  revalidatePath(`/ledger/persons/${parentId}`);
  revalidatePath("/ledger");
}

function parseEventTypeFromForm(formData: FormData): MatterEventType {
  const raw = String(formData.get("eventType") ?? "OTHER").trim();
  const allowed: MatterEventType[] = [
    "ARREST_MEA",
    "CABINET_TAKEN",
    "GAV",
    "POLICE_AUDITION",
    "PROC_INTERROGATION",
    "PLEA_NEGOTIATION",
    "COMPARUTION",
    "PROCEDURE_ADVANCED",
    "OTHER",
  ];
  return allowed.includes(raw as MatterEventType) ? (raw as MatterEventType) : "OTHER";
}

export async function addMatterEvent(matterId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);
  const eventType = parseEventTypeFromForm(formData);
  const customLabel = String(formData.get("customLabel") ?? "").trim();
  const label = matterEventLabel(eventType, customLabel);
  const description = String(formData.get("description") ?? "").trim();
  const occurredAtRaw = String(formData.get("occurredAt") ?? "");
  const occurredAt = occurredAtRaw ? new Date(occurredAtRaw) : new Date();
  if (eventType === "OTHER" && !customLabel) return;
  if (Number.isNaN(occurredAt.getTime())) return;
  await scorpDb.matterEvent.create({
    data: {
      matterId,
      eventType,
      label,
      description: description || null,
      occurredAt,
      createdById: user.id,
    },
  });
  revalidatePath(`/portal/matters/${matterId}`);
}

export async function updateMatterEvent(eventId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  const ev = await scorpDb.matterEvent.findUnique({ where: { id: eventId } });
  if (!ev) return;
  await assertMatterAccess(user, ev.matterId);
  const eventType = parseEventTypeFromForm(formData);
  const customLabel = String(formData.get("customLabel") ?? "").trim();
  const label = matterEventLabel(eventType, customLabel);
  const description = String(formData.get("description") ?? "").trim();
  const occurredAtRaw = String(formData.get("occurredAt") ?? "");
  const occurredAt = occurredAtRaw ? new Date(occurredAtRaw) : ev.occurredAt;
  if (eventType === "OTHER" && !customLabel) return;
  if (Number.isNaN(occurredAt.getTime())) return;
  await scorpDb.matterEvent.update({
    where: { id: eventId },
    data: {
      eventType,
      label,
      description: description || null,
      occurredAt,
    },
  });
  revalidatePath(`/portal/matters/${ev.matterId}`);
}

export async function updateMatterIdentity(matterId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);
  const title = String(formData.get("title") ?? "").trim();
  const numberRaw = String(formData.get("number") ?? "").trim();
  const titleLocked = formData.get("titleLocked") === "on";
  const data: { title?: string; number?: string; titleLocked?: boolean } = { titleLocked };
  if (title) data.title = title;
  if (numberRaw && hasMinRole(user.siteRole, SiteRole.MANAGER) && isValidMatterNumber(numberRaw)) {
    const clash = await scorpDb.matter.findFirst({
      where: { number: numberRaw, NOT: { id: matterId } },
      select: { id: true },
    });
    if (!clash) data.number = numberRaw;
  }
  await scorpDb.matter.update({ where: { id: matterId }, data });
  if (!titleLocked) {
    const { refreshMatterTitleIfAuto } = await import("@/lib/matter/refresh-matter-title");
    await refreshMatterTitleIfAuto(matterId);
  }
  revalidatePath(`/portal/matters/${matterId}`);
  revalidatePath("/portal/matters");
}

export async function alignMatterOpenedToFirstPresence(matterId: string) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);
  const first = await scorpDb.commisPresence.findFirst({
    where: { matterId },
    orderBy: { startedAt: "asc" },
    select: { startedAt: true },
  });
  if (!first) return;
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: { openedAt: true },
  });
  if (!matter) return;
  if (first.startedAt.getTime() === matter.openedAt.getTime()) return;
  const { revalidateCommisSurfaces } = await import("@/lib/commis/commis-revalidate");
  await scorpDb.matter.update({
    where: { id: matterId },
    data: { openedAt: first.startedAt, factsAt: first.startedAt },
  });
  revalidateCommisSurfaces();
  revalidatePath(`/portal/matters/${matterId}`);
  revalidatePath("/portal/matters");
  revalidatePath("/portal/tools/commis-bordereau");
}

export async function deleteMatterEvent(eventId: string) {
  const { user } = await requireMinRole(SiteRole.MANAGER);
  const ev = await scorpDb.matterEvent.findUnique({ where: { id: eventId } });
  if (!ev) return;
  await assertMatterAccess(user, ev.matterId);
  await scorpDb.matterEvent.delete({ where: { id: eventId } });
  revalidatePath(`/portal/matters/${ev.matterId}`);
}

export async function deleteMatter(matterId: string, confirmTitle: string) {
  const { user } = await requireMinRole(SiteRole.MANAGER);
  await assertMatterAccess(user, matterId);
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: { title: true },
  });
  if (!matter) return { ok: false as const, error: "not_found" };
  if (confirmTitle.trim() !== matter.title.trim()) {
    return { ok: false as const, error: "confirm_mismatch" };
  }
  await scorpDb.matter.delete({ where: { id: matterId } });
  revalidatePath("/portal/matters");
  return { ok: true as const };
}

export async function pinMatterArticle(matterId: string, formData: FormData) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);
  const articleId = String(formData.get("legalArticleId") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!articleId) return;
  await scorpDb.matterArticlePin.upsert({
    where: { matterId_legalArticleId: { matterId, legalArticleId: articleId } },
    create: { matterId, legalArticleId: articleId, note: note || null },
    update: { note: note || null },
  });
  const { refreshMatterTitleIfAuto } = await import("@/lib/matter/refresh-matter-title");
  await refreshMatterTitleIfAuto(matterId);
  revalidatePath(`/portal/matters/${matterId}`);
}

export async function linkLedgerVehicleToMatter(matterId: string, formData: FormData) {
  const { user } = await requireUser();
  if (!user.ledgerAccess) return;
  await requireMinRole(SiteRole.ASSISTANT);
  await assertMatterAccess(user, matterId);
  const plate = String(formData.get("plate") ?? "");
  const normalized = normalizePlate(plate);
  if (!normalized) return;
  const vehicle = await scorpDb.ledgerVehicle.findUnique({ where: { plateNormalized: normalized } });
  if (!vehicle) return;
  await scorpDb.ledgerVehicle.update({
    where: { id: vehicle.id },
    data: { matterId },
  });
  revalidatePath(`/portal/matters/${matterId}`);
}

export async function addSighting(formData: FormData) {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return;
  const freeText = String(formData.get("freeText") ?? "").trim();
  if (!freeText) return;
  await scorpDb.sighting.create({
    data: {
      freeText,
      personId: String(formData.get("personId") ?? "") || null,
      vehicleId: String(formData.get("vehicleId") ?? "") || null,
      placeId: String(formData.get("placeId") ?? "") || null,
      createdById: user.id,
    },
  });
  revalidatePath("/ledger");
}

export async function createLedgerSighting(formData: FormData): Promise<LedgerActionResult> {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return { ok: false, error: "Lecture seule" };
  const freeText = String(formData.get("freeText") ?? "").trim();
  if (!freeText) return { ok: false, error: "Description requise" };

  const personId = String(formData.get("personId") ?? "").trim() || null;
  const vehicleId = String(formData.get("vehicleId") ?? "").trim() || null;
  const placeId = String(formData.get("placeId") ?? "").trim() || null;
  const relatedPersonId = String(formData.get("relatedPersonId") ?? "").trim() || null;

  if (!personId && !vehicleId && !placeId) {
    return { ok: false, error: "Rattacher au moins une entité" };
  }

  const occurredRaw = String(formData.get("occurredAt") ?? "").trim();
  let occurredAt = new Date();
  if (occurredRaw) {
    const parsed = new Date(occurredRaw);
    if (Number.isNaN(parsed.getTime())) {
      return { ok: false, error: "Date invalide" };
    }
    occurredAt = parsed;
  }

  await scorpDb.sighting.create({
    data: {
      freeText,
      occurredAt,
      personId,
      relatedPersonId,
      vehicleId,
      placeId,
      createdById: user.id,
    },
  });
  if (personId && relatedPersonId) {
    await upsertLedgerEdge({
      fromKind: "person",
      fromId: personId,
      toKind: "person",
      toId: relatedPersonId,
      category: "OBSERVATION",
      createdByUserId: user.id,
      observation: { note: freeText, date: occurredAt.toISOString() },
    });
  }
  revalidatePath("/ledger");

  const focusKind = (personId ? "person" : vehicleId ? "vehicle" : "place") as LedgerNodeKind;
  const focusRaw = personId ?? vehicleId ?? placeId;
  return { ok: true, focusNodeId: nodeId(focusKind, focusRaw!) };
}

export async function linkLedgerEntityToMatter(formData: FormData): Promise<LedgerActionResult> {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return { ok: false, error: "Lecture seule" };
  await requireMinRole(SiteRole.ASSISTANT);

  const matterId = String(formData.get("matterId") ?? "").trim();
  const entityKind = String(formData.get("entityKind") ?? "") as LedgerNodeKind;
  const entityId = String(formData.get("entityId") ?? "").trim();
  if (!matterId || !entityId) return { ok: false, error: "Dossier et entité requis" };

  const matter = await scorpDb.matter.findUnique({ where: { id: matterId }, select: { id: true } });
  if (!matter) return { ok: false, error: "Dossier introuvable" };

  if (entityKind === "person") {
    await scorpDb.ledgerPerson.update({ where: { id: entityId }, data: { matterId } });
  } else if (entityKind === "vehicle") {
    await scorpDb.ledgerVehicle.update({ where: { id: entityId }, data: { matterId } });
  } else {
    return { ok: false, error: "Seules personne et véhicule peuvent être liées à un dossier" };
  }

  revalidatePath("/ledger");
  return { ok: true, focusNodeId: nodeId(entityKind, entityId) };
}

export async function createLedgerPerson(formData: FormData): Promise<LedgerActionResult> {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return { ok: false, error: "Lecture seule" };
  const displayName = String(formData.get("displayName") ?? "").trim();
  if (!displayName) return { ok: false, error: "Nom requis" };
  const aliasRaw = String(formData.get("aliases") ?? "").trim();
  const aliases = aliasRaw
    ? aliasRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const person = await scorpDb.ledgerPerson.create({
    data: { displayName, aliases },
  });
  revalidatePath("/ledger");
  return { ok: true, focusNodeId: nodeId("person", person.id) };
}

export async function createLedgerPlace(formData: FormData): Promise<LedgerActionResult> {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return { ok: false, error: "Lecture seule" };
  const label = String(formData.get("label") ?? "").trim();
  if (!label) return { ok: false, error: "Libellé requis" };
  const place = await scorpDb.ledgerPlace.create({ data: { label } });
  revalidatePath("/ledger");
  return { ok: true, focusNodeId: nodeId("place", place.id) };
}

export async function createLedgerGroup(formData: FormData): Promise<LedgerActionResult> {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return { ok: false, error: "Lecture seule" };
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { ok: false, error: "Nom requis" };
  const groupKind = String(formData.get("groupKind") ?? "").trim() || null;
  const group = await scorpDb.ledgerGroup.create({ data: { name, kind: groupKind } });
  revalidatePath("/ledger");
  return { ok: true, focusNodeId: nodeId("group", group.id) };
}

export type LedgerGraphSearchNode = {
  id: string;
  kind: LedgerNodeKind;
  label: string;
};

export async function searchLedgerGraphNodes(query: string): Promise<LedgerGraphSearchNode[]> {
  const { user } = await requireUser();
  if (!user.ledgerAccess) return [];
  await requireMinRole(SiteRole.ASSISTANT);
  const q = query.trim();
  if (q.length < 1) return [];

  const plate = normalizePlate(q);
  const out: LedgerGraphSearchNode[] = [];

  const persons = await scorpDb.ledgerPerson.findMany({
    where: {
      OR: [
        { displayName: { contains: q, mode: "insensitive" } },
        { aliases: { has: q } },
      ],
    },
    take: 8,
    select: { id: true, displayName: true },
  });
  for (const p of persons) {
    out.push({ id: nodeId("person", p.id), kind: "person", label: p.displayName });
  }

  const vehicles = await scorpDb.ledgerVehicle.findMany({
    where: {
      OR: [
        { plateDisplay: { contains: q, mode: "insensitive" } },
        { plateNormalized: { contains: plate } },
      ],
    },
    take: 8,
    select: { id: true, plateDisplay: true },
  });
  for (const v of vehicles) {
    out.push({ id: nodeId("vehicle", v.id), kind: "vehicle", label: v.plateDisplay });
  }

  const groups = await scorpDb.ledgerGroup.findMany({
    where: { name: { contains: q, mode: "insensitive" } },
    take: 5,
    select: { id: true, name: true },
  });
  for (const g of groups) {
    out.push({ id: nodeId("group", g.id), kind: "group", label: g.name });
  }

  const places = await scorpDb.ledgerPlace.findMany({
    where: { label: { contains: q, mode: "insensitive" } },
    take: 5,
    select: { id: true, label: true },
  });
  for (const p of places) {
    out.push({ id: nodeId("place", p.id), kind: "place", label: p.label });
  }

  return out.slice(0, 15);
}

export async function searchMattersForLedger(query: string) {
  const { user } = await requireUser();
  if (!user.ledgerAccess) return [];
  await requireMinRole(SiteRole.ASSISTANT);
  const q = query.trim();
  if (q.length < 2) return [];
  return scorpDb.matter.findMany({
    where: {
      OR: [
        { number: { contains: q, mode: "insensitive" } },
        { title: { contains: q, mode: "insensitive" } },
      ],
    },
    take: 12,
    select: { id: true, number: true, title: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createLedgerLink(formData: FormData): Promise<LedgerActionResult> {
  const { user } = await requireUser();
  if (!user.ledgerWrite) return { ok: false, error: "Lecture seule" };

  const linkKind = String(formData.get("linkKind") ?? "") as LedgerLinkKind;
  const sourceComposite = String(formData.get("sourceId") ?? "");
  const targetComposite = String(formData.get("targetId") ?? "");
  const freeText = String(formData.get("freeText") ?? "").trim();

  const a = parseNodeId(sourceComposite);
  const b = parseNodeId(targetComposite);
  if (!a || !b) return { ok: false, error: "Nœuds invalides" };

  if (
    !allowedLinkKinds(
      { id: sourceComposite, kind: a.kind },
      { id: targetComposite, kind: b.kind },
    ).includes(linkKind)
  ) {
    return { ok: false, error: "Lien non autorisé pour cette paire" };
  }

  try {
    switch (linkKind) {
      case "owns": {
        const ordered = orderedForOwns(a.kind, a.id, b.kind, b.id);
        if (!ordered) return { ok: false, error: "Propriété : personne et véhicule" };
        await scorpDb.ledgerVehicle.update({
          where: { id: ordered.vehicleId },
          data: { ownerId: ordered.personId },
        });
        await upsertLedgerEdge({
          fromKind: "person",
          fromId: ordered.personId,
          toKind: "vehicle",
          toId: ordered.vehicleId,
          category: "PROPERTY",
          label: "propriétaire",
          createdByUserId: user.id,
        });
        revalidatePath("/ledger");
        return { ok: true, focusNodeId: nodeId("vehicle", ordered.vehicleId) };
      }
      case "member_of": {
        const ordered = orderedForMemberOf(a.kind, a.id, b.kind, b.id);
        if (!ordered) return { ok: false, error: "Groupe : personne et collectif" };
        await scorpDb.personGroupLink.upsert({
          where: {
            personId_groupId: { personId: ordered.personId, groupId: ordered.groupId },
          },
          create: { personId: ordered.personId, groupId: ordered.groupId },
          update: {},
        });
        await upsertLedgerEdge({
          fromKind: "person",
          fromId: ordered.personId,
          toKind: "group",
          toId: ordered.groupId,
          category: "MEMBERSHIP",
          createdByUserId: user.id,
        });
        revalidatePath("/ledger");
        return { ok: true, focusNodeId: nodeId("person", ordered.personId) };
      }
      case "matter_link": {
        const pair = matterAndEntity(a.kind, a.id, b.kind, b.id);
        if (!pair) return { ok: false, error: "Dossier : lier une personne ou un véhicule" };
        if (pair.entityKind === "person") {
          await scorpDb.ledgerPerson.update({
            where: { id: pair.entityId },
            data: { matterId: pair.matterId },
          });
        } else {
          await scorpDb.ledgerVehicle.update({
            where: { id: pair.entityId },
            data: { matterId: pair.matterId },
          });
        }
        await upsertLedgerEdge({
          fromKind: pair.entityKind,
          fromId: pair.entityId,
          toKind: "matter",
          toId: pair.matterId,
          category: "CLIENT_DEFENSE",
          createdByUserId: user.id,
        });
        revalidatePath("/ledger");
        return { ok: true, focusNodeId: nodeId(pair.entityKind, pair.entityId) };
      }
      case "co_sighting": {
        if (!freeText) return { ok: false, error: "Description de l'observation requise" };
        const ids = sightingIdsFromPair(a.kind, a.id, b.kind, b.id);
        const isPersonPair = a.kind === "person" && b.kind === "person";
        if (isPersonPair) {
          if (!ids.personId || !ids.relatedPersonId) {
            return { ok: false, error: "Observation : deux personnes distinctes" };
          }
        } else {
          const linked = [ids.personId, ids.vehicleId, ids.placeId].filter(Boolean).length;
          if (linked < 2) {
            return { ok: false, error: "Observation : choisir deux entités compatibles" };
          }
        }
        await scorpDb.sighting.create({
          data: {
            freeText,
            personId: ids.personId,
            relatedPersonId: ids.relatedPersonId,
            vehicleId: ids.vehicleId,
            placeId: ids.placeId,
            createdById: user.id,
          },
        });
        if (ids.personId && ids.relatedPersonId) {
          await upsertLedgerEdge({
            fromKind: "person",
            fromId: ids.personId,
            toKind: "person",
            toId: ids.relatedPersonId,
            category: "OBSERVATION",
            label: freeText.slice(0, 80),
            createdByUserId: user.id,
            observation: { note: freeText },
          });
        } else {
          const fromKind = (ids.personId ? "person" : ids.vehicleId ? "vehicle" : "place") as LedgerNodeKind;
          const fromId = ids.personId ?? ids.vehicleId ?? ids.placeId!;
          const toKind = (ids.placeId && fromKind !== "place"
            ? "place"
            : ids.vehicleId && fromKind !== "vehicle"
              ? "vehicle"
              : null) as LedgerNodeKind | null;
          const toId = ids.placeId && fromKind !== "place" ? ids.placeId : ids.vehicleId && fromKind !== "vehicle" ? ids.vehicleId : null;
          if (toKind && toId) {
            await upsertLedgerEdge({
              fromKind,
              fromId,
              toKind,
              toId,
              category: toKind === "place" ? "LOCATION" : "OBSERVATION",
              createdByUserId: user.id,
              observation: { note: freeText },
            });
          }
        }
        revalidatePath("/ledger");
        const focusKind = (ids.personId ? "person" : ids.vehicleId ? "vehicle" : "place") as LedgerNodeKind;
        const focusRaw = ids.personId ?? ids.vehicleId ?? ids.placeId ?? a.id;
        return { ok: true, focusNodeId: nodeId(focusKind, focusRaw) };
      }
      default:
        return { ok: false, error: "Type de lien inconnu" };
    }
  } catch {
    return { ok: false, error: "Enregistrement impossible" };
  }
}
