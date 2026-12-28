import { canCreateContractOnOrgAsync } from "@/lib/contracts/org-access";
import { listAccessibleEmployerOrganizations } from "@/lib/portal-employer-access";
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
      ibanPro: true,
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
  if (!(await canCreateContractOnOrgAsync(user, org))) return { ok: false, code: "forbidden" };
  return { ok: true, org };
}

export async function listEngagementOrganizations(user: MatterAccessUser) {
  const rows = await listAccessibleEmployerOrganizations(user);
  return rows.map((o) => ({
    id: o.id,
    displayName: o.displayName,
    legalName: o.legalName,
    representativeName: o.representativeName,
    logoStorageKey: o.logoStorageKey,
    defaultSectorId: o.defaultSectorId,
  }));
}