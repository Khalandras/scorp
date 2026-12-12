import type { MatterOrigin, MatterStatus, MatterType, Prisma } from "@khalandras/db-scorp";
import { canViewAllMatters, matterListWhere, type MatterAccessUser } from "@/lib/matter-access";

import type { ClientOrgContext } from "@/lib/org/client-org-context";
import { assertOrgIdAllowed } from "@/lib/matter-scope";

export type MatterListSearchParams = {
  q?: string;
  type?: string;
  origin?: string;
  status?: string;
  assigned?: string;
  sort?: string;
  age?: string;
  fav?: string;
  scope?: string;
  orgId?: string;
  /** Filtre structure depuis dossier contrats (staff), sans assertOrgIdAllowed */
  orgDossier?: string;
  /** Conseil rattaché à une structure employeur */
  employment?: string;
};

export type MatterListSort = "updated" | "deadline" | "opened";

export function resolveMatterListSort(params: MatterListSearchParams, staffDefault: boolean): MatterListSort {
  if (params.sort === "updated" || params.sort === "deadline" || params.sort === "opened") {
    return params.sort;
  }
  return staffDefault ? "opened" : "updated";
}

export function matterListOrderBy(sort: MatterListSort) {
  if (sort === "opened") {
    return [
      { factsAt: { sort: "desc" as const, nulls: "last" as const } },
      { openedAt: "desc" as const },
    ];
  }
  if (sort === "deadline") {
    return [
      { nextDeadlineAt: { sort: "asc" as const, nulls: "last" as const } },
      { updatedAt: "desc" as const },
    ];
  }
  return [{ updatedAt: "desc" as const }];
}

const ageBuckets = new Set(["7d", "30d", "90d", "90d_plus"]);

export function matterOpenedAtRange(age: string): { gte?: Date; lt?: Date } | null {
  if (!ageBuckets.has(age)) return null;
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  if (age === "7d") return { gte: new Date(now - 7 * day) };
  if (age === "30d") return { gte: new Date(now - 30 * day), lt: new Date(now - 7 * day) };
  if (age === "90d") return { gte: new Date(now - 90 * day), lt: new Date(now - 30 * day) };
  return { lt: new Date(now - 90 * day) };
}

const matterTypes = new Set<string>(["PENAL", "AFFAIRES", "CONSEIL"]);
const matterOrigins = new Set<string>([
  "COMMIS_OFFICE",
  "RETAINER",
  "REFERRAL",
  "INTERNAL",
  "OTHER",
]);
const matterStatuses = new Set<string>(["OPEN", "SUSPENDED", "CLOSED"]);

export function buildMatterListWhere(
  user: MatterAccessUser,
  params: MatterListSearchParams,
  orgContext?: ClientOrgContext,
): Prisma.MatterWhereInput {
  const q = params.q?.trim();
  const assigned = params.assigned?.trim();

  let assignedUserId: string | undefined;
  let viewAll = false;

  if (canViewAllMatters(user)) {
    if (assigned === "me") assignedUserId = user.id;
    else if (assigned && assigned !== "all") assignedUserId = assigned;
    else viewAll = true;
  } else {
    if (assigned === "all") viewAll = true;
    else if (assigned && assigned !== "me") assignedUserId = assigned;
    else assignedUserId = user.id;
  }

  let clientScope: "all" | "personal" | "org" | undefined;
  if (params.scope === "personal" || params.scope === "org" || params.scope === "all") {
    clientScope = params.scope;
  }

  const base = matterListWhere(user, {
    assignedUserId: viewAll ? undefined : assignedUserId,
    viewAll,
    orgContext,
    clientScope,
  });

  const and: Prisma.MatterWhereInput[] = [base];

  if (q) {
    and.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { number: { contains: q, mode: "insensitive" } },
        { clientRecord: { displayName: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  if (params.type && matterTypes.has(params.type)) {
    and.push({ type: params.type as MatterType });
  }

  if (params.origin && matterOrigins.has(params.origin)) {
    and.push({ origin: params.origin as MatterOrigin });
  }

  if (params.status && matterStatuses.has(params.status)) {
    and.push({ status: params.status as MatterStatus });
  }

  if (params.employment === "1") {
    and.push({ type: "CONSEIL", organizationId: { not: null } });
  }

  if (params.fav === "1") {
    and.push({ favorites: { some: { userId: user.id } } });
  }

  const ageRange = params.age ? matterOpenedAtRange(params.age) : null;
  if (ageRange) {
    const opened: Prisma.DateTimeFilter = {};
    if (ageRange.gte) opened.gte = ageRange.gte;
    if (ageRange.lt) opened.lt = ageRange.lt;
    and.push({ openedAt: opened });
  }

  const dossierOrgId = params.orgDossier?.trim();
  if (dossierOrgId) {
    and.push({ organizationId: dossierOrgId });
  } else {
    const orgId = params.orgId?.trim();
    if (
      orgId &&
      orgContext &&
      clientScope === "org" &&
      assertOrgIdAllowed(orgContext, orgId)
    ) {
      and.push({ organizationId: orgId });
    }
  }

  if (and.length === 1) return and[0];
  return { AND: and };
}
