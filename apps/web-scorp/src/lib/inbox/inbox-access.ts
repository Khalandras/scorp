import type { Prisma } from "@khalandras/db-scorp";
import { InboxThreadSource, SiteRole, scorpDb } from "@khalandras/db-scorp";
import { canViewOrgContractDossier } from "@/lib/contracts/org-contract-dossier-access";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import {
  canViewAllMatters,
  isStaffMatterUser,
  userCanAccessMatter,
  type MatterAccessUser,
} from "@/lib/matter-access";
import { hasMinRole } from "@/lib/session";
import { notFound } from "next/navigation";

export type InboxAccessUser = MatterAccessUser;

export function isInboxStaff(user: InboxAccessUser): boolean {
  return hasMinRole(user.siteRole, SiteRole.ASSISTANT);
}

export async function inboxListWhere(user: InboxAccessUser): Promise<Prisma.InboxThreadWhereInput> {
  if (canViewAllMatters(user)) return {};

  if (isInboxStaff(user)) {
    const assignments = await scorpDb.matterAssignment.findMany({
      where: { userId: user.id },
      select: { matterId: true },
    });
    const matterIds = assignments.map((a) => a.matterId);
    return {
      OR: [
        { assignedToUserId: user.id },
        ...(matterIds.length ? [{ matterId: { in: matterIds } }] : []),
        { source: InboxThreadSource.PUBLIC_FORM },
      ],
    };
  }

  const ctx = await loadClientOrgContext(user.id);
  const orgIds = ctx.memberships.filter((m) => m.status === "ACTIVE").map((m) => m.organizationId);

  const matterScope: Prisma.MatterWhereInput[] = [
    { clientUserId: user.id },
    { clientRecord: { linkedUserId: user.id } },
  ];
  for (const orgId of orgIds) {
    matterScope.push({ organizationId: orgId });
  }

  return {
    OR: [
      { clientUserId: user.id },
      ...(orgIds.length ? [{ organizationId: { in: orgIds } }] : []),
      { matter: { OR: matterScope } },
    ],
  };
}

export async function userCanAccessInboxThread(user: InboxAccessUser, threadId: string): Promise<boolean> {
  const thread = await scorpDb.inboxThread.findUnique({
    where: { id: threadId },
    select: {
      clientUserId: true,
      matterId: true,
      organizationId: true,
      clientRecordId: true,
      assignedToUserId: true,
      source: true,
    },
  });
  if (!thread) return false;

  if (canViewAllMatters(user)) return true;

  if (isInboxStaff(user)) {
    if (thread.assignedToUserId === user.id) return true;
    if (thread.source === InboxThreadSource.PUBLIC_FORM) return true;
    if (thread.matterId) {
      const assigned = await scorpDb.matterAssignment.findFirst({
        where: { matterId: thread.matterId, userId: user.id },
        select: { id: true },
      });
      if (assigned) return true;
    }
    return false;
  }

  if (thread.clientUserId === user.id) return true;
  if (thread.matterId && (await userCanAccessMatter(user, thread.matterId))) return true;
  if (thread.organizationId) {
    const org = await scorpDb.employerOrganization.findUnique({
      where: { id: thread.organizationId },
      select: {
        id: true,
        ownerUserId: true,
        createdByUserId: true,
        status: true,
      },
    });
    if (org && (await canViewOrgContractDossier(user, org))) return true;
  }
  if (thread.clientRecordId) {
    const record = await scorpDb.clientRecord.findFirst({
      where: { id: thread.clientRecordId, linkedUserId: user.id },
      select: { id: true },
    });
    if (record) return true;
  }
  return false;
}

export async function assertInboxThreadAccess(user: InboxAccessUser, threadId: string): Promise<void> {
  const ok = await userCanAccessInboxThread(user, threadId);
  if (!ok) notFound();
}

export function canPostInternalNote(user: InboxAccessUser): boolean {
  return isInboxStaff(user);
}

export function canManageInboxThread(user: InboxAccessUser): boolean {
  return isInboxStaff(user);
}

export type InboxThreadFilter = {
  matterId?: string;
  organizationId?: string;
  clientRecordId?: string;
  clientUserId?: string;
};

export function mergeInboxFilter(
  base: Prisma.InboxThreadWhereInput,
  filter: InboxThreadFilter,
): Prisma.InboxThreadWhereInput {
  const extra: Prisma.InboxThreadWhereInput = {};
  if (filter.matterId) extra.matterId = filter.matterId;
  if (filter.organizationId) extra.organizationId = filter.organizationId;
  if (filter.clientRecordId) extra.clientRecordId = filter.clientRecordId;
  if (filter.clientUserId) extra.clientUserId = filter.clientUserId;
  if (Object.keys(extra).length === 0) return base;
  return { AND: [base, extra] };
}
