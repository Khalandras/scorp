import type { ClientOrgContext } from "@/lib/org/client-org-context";
import { orgMembershipsWithMatterRead } from "@/lib/matter-scope";
import { scorpDb } from "@khalandras/db-scorp";

export type PortalOrgOption = { id: string; displayName: string };

export async function loadPortalOrgOptions(ctx: ClientOrgContext): Promise<PortalOrgOption[]> {
  const ids = orgMembershipsWithMatterRead(ctx).map((m) => m.organizationId);
  if (ids.length === 0) return [];
  const rows = await scorpDb.employerOrganization.findMany({
    where: { id: { in: ids }, status: "ACTIVE" },
    select: { id: true, displayName: true },
    orderBy: { displayName: "asc" },
  });
  return rows;
}