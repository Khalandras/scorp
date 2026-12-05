import { canCreateContractOnOrg } from "@/lib/contracts/org-access";
import { canGenerateEngagements } from "@/lib/engagements/engagement-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";

export async function loadEngagementOrganization(organizationId: string) {
  return scorpDb.employerOrganization.findFirst({
    where: { id: organizationId, status: "ACTIVE" },
    select: {
      id: true,
      legalName: true,
      displayName: true,
      representativeName: true,
      ownerUserId: true,
      createdByUserId: true,
      status: true,
      defaultSectorId: true,
    },
  });
}

export type EngagementOrgAssertResult =
  | { ok: true; org: NonNullable<Awaited<ReturnType<typeof loadEngagementOrganization>>> }
  | { ok: false; code: "not_found" | "forbidden" };

export async function assertEngagementOrganization(
  user: MatterAccessUser,
  organizationId: string,
): Promise<EngagementOrgAssertResult> {
  const org = await loadEngagementOrganization(organizationId);
  if (!org) return { ok: false, code: "not_found" };
  if (!canCreateContractOnOrg(user, org)) return { ok: false, code: "forbidden" };
  return { ok: true, org };
}

export async function listEngagementOrganizations(user: MatterAccessUser) {
  const where = canGenerateEngagements(user)
    ? { status: "ACTIVE" as const }
    : {
        status: "ACTIVE" as const,
        OR: [
          { ownerUserId: user.id },
          { AND: [{ createdByUserId: user.id }, { ownerUserId: null }] },
        ],
      };
  return scorpDb.employerOrganization.findMany({
    where,
    orderBy: { displayName: "asc" },
    select: {
      id: true,
      displayName: true,
      legalName: true,
      representativeName: true,
      logoStorageKey: true,
      defaultSectorId: true,
    },
  });
}