import { isContractsStaff } from "@/lib/contracts/access";
import { assertClientRecordAccess, type MatterAccessUser } from "@/lib/matter-access";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { listAccessibleEmployerOrganizations } from "@/lib/portal-employer-access";
import type { User } from "@khalandras/db-scorp";
import { scorpDb } from "@khalandras/db-scorp";

export function requireCrmStaff(user: Pick<User, "siteRole">): boolean {
  return isContractsStaff(user);
}

export async function userCanAccessEmployerOrgId(
  user: MatterAccessUser & Pick<User, "id" | "siteRole">,
  organizationId: string,
): Promise<boolean> {
  const orgs = await listAccessibleEmployerOrganizations(user);
  return orgs.some((o) => o.id === organizationId);
}

export async function assertEmployerOrgCrmAccess(
  user: MatterAccessUser & Pick<User, "id" | "siteRole">,
  organizationId: string,
): Promise<void> {
  if (!requireCrmStaff(user)) {
    throw new Error("forbidden");
  }
  const ok = await userCanAccessEmployerOrgId(user, organizationId);
  if (!ok) throw new Error("forbidden");
}

export async function assertCrmTargetsAccess(
  user: MatterAccessUser & Pick<User, "id" | "siteRole">,
  targets: {
    organizationId?: string | null;
    clientRecordId?: string | null;
    matterId?: string | null;
  },
): Promise<void> {
  if (!requireCrmStaff(user)) throw new Error("forbidden");

  const { organizationId, clientRecordId, matterId } = targets;
  if (!organizationId && !clientRecordId && !matterId) {
    throw new Error("invalid_target");
  }

  if (organizationId) {
    await assertEmployerOrgCrmAccess(user, organizationId);
  }
  if (clientRecordId) {
    await assertClientRecordAccess(user, clientRecordId);
  }
  if (matterId) {
    const orgContext = await loadClientOrgContext(user.id);
    const matter = await scorpDb.matter.findFirst({
      where: { AND: [{ id: matterId }, buildMatterListWhere(user, {}, orgContext)] },
      select: { id: true },
    });
    if (!matter) throw new Error("forbidden");
  }
}