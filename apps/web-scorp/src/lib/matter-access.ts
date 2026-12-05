import type { MatterType, MatterVisibility, Prisma, SiteRole, User } from "@khalandras/db-scorp";
import { SiteRole as SiteRoleEnum, scorpDb } from "@khalandras/db-scorp";
import type { ClientOrgContext } from "@/lib/org/client-org-context";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { hasOrgGrant, type OrgGrants } from "@/lib/org/grants";
import { hasMinRole } from "@/lib/session";
import { notFound } from "next/navigation";

export type MatterAccessUser = Pick<
  User,
  "id" | "siteRole" | "isCeo" | "khandralasModerator"
>;

export function canViewAllMatters(user: MatterAccessUser): boolean {
  if (user.isCeo || user.khandralasModerator) return true;
  return hasMinRole(user.siteRole, SiteRoleEnum.MANAGER);
}

export function isStaffMatterUser(user: MatterAccessUser): boolean {
  return hasMinRole(user.siteRole, SiteRoleEnum.ASSISTANT);
}

export function canManageAssignments(user: MatterAccessUser): boolean {
  return canViewAllMatters(user);
}

function clientPersonalWhere(userId: string): Prisma.MatterWhereInput {
  return {
    OR: [{ clientUserId: userId }, { clientRecord: { linkedUserId: userId } }],
  };
}

function penalColleagueBlock(userId: string): Prisma.MatterWhereInput {
  return {
    NOT: {
      AND: [{ type: "PENAL" as MatterType }, { clientUserId: { not: userId } }],
    },
  };
}

function orgMatterClausesForMember(
  userId: string,
  organizationId: string,
  grants: OrgGrants,
): Prisma.MatterWhereInput[] {
  const clauses: Prisma.MatterWhereInput[] = [];
  const base = {
    organizationId,
    ...penalColleagueBlock(userId),
  };

  if (hasOrgGrant(grants, "matters:read_org_broad")) {
    clauses.push({
      ...base,
      visibility: { in: ["ORG_BROAD", "ORG_RESTRICTED"] as MatterVisibility[] },
    });
  } else if (hasOrgGrant(grants, "matters:read_org_restricted")) {
    clauses.push({
      ...base,
      visibility: "ORG_RESTRICTED",
    });
  }

  return clauses;
}

export function matterListWhere(
  user: MatterAccessUser,
  opts?: {
    assignedUserId?: string | null;
    viewAll?: boolean;
    orgContext?: ClientOrgContext;
    clientScope?: "all" | "personal" | "org";
  },
): Prisma.MatterWhereInput {
  if (!isStaffMatterUser(user)) {
    const personal = clientPersonalWhere(user.id);
    const orgCtx = opts?.orgContext;
    const scope = opts?.clientScope ?? "all";

    if (!orgCtx || orgCtx.clientKind === "INDIVIDUAL" || orgCtx.memberships.length === 0) {
      return personal;
    }

    const orgParts: Prisma.MatterWhereInput[] = [];
    for (const m of orgCtx.memberships) {
      if (m.status !== "ACTIVE") continue;
      orgParts.push(...orgMatterClausesForMember(user.id, m.organizationId, m.grants));
    }

    if (scope === "personal") return personal;
    if (scope === "org") {
      return orgParts.length ? { OR: orgParts } : { id: { in: [] } };
    }

    return orgParts.length ? { OR: [personal, ...orgParts] } : personal;
  }

  if (canViewAllMatters(user) && opts?.viewAll !== false && !opts?.assignedUserId) {
    return {};
  }

  const assignedId =
    opts?.assignedUserId === undefined && !canViewAllMatters(user)
      ? user.id
      : opts?.assignedUserId ?? undefined;

  if (assignedId) {
    return {
      assignments: { some: { userId: assignedId } },
    };
  }

  if (canViewAllMatters(user)) {
    return {};
  }

  return {
    assignments: { some: { userId: user.id } },
  };
}

export async function userCanAccessMatter(
  user: MatterAccessUser,
  matterId: string,
  orgContext?: ClientOrgContext,
): Promise<boolean> {
  if (!isStaffMatterUser(user)) {
    const ctx = orgContext ?? (await loadClientOrgContext(user.id));
    const orgParts: Prisma.MatterWhereInput[] = [];
    for (const m of ctx.memberships) {
      if (m.status !== "ACTIVE") continue;
      orgParts.push(...orgMatterClausesForMember(user.id, m.organizationId, m.grants));
    }

    const matter = await scorpDb.matter.findFirst({
      where: {
        id: matterId,
        OR: [clientPersonalWhere(user.id), ...orgParts],
      },
      select: { id: true },
    });
    return Boolean(matter);
  }

  if (canViewAllMatters(user)) return true;

  const assigned = await scorpDb.matterAssignment.findFirst({
    where: { matterId, userId: user.id },
    select: { id: true },
  });
  return Boolean(assigned);
}

export async function assertMatterAccess(user: MatterAccessUser, matterId: string): Promise<void> {
  const ok = await userCanAccessMatter(user, matterId);
  if (!ok) notFound();
}

export async function assertClientRecordAccess(
  user: MatterAccessUser,
  clientRecordId: string,
): Promise<void> {
  if (canViewAllMatters(user) || isStaffMatterUser(user)) return;

  const linked = await scorpDb.clientRecord.findFirst({
    where: {
      id: clientRecordId,
      matters: { some: { assignments: { some: { userId: user.id } } } },
    },
    select: { id: true },
  });
  if (!linked) notFound();
}