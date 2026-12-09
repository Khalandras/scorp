import { userCanAccessMatter, type MatterAccessUser } from "@/lib/matter-access";
import { applyMatterToEngagementParams } from "@/lib/engagements/matter-engagement-sync";
import { scorpDb } from "@khalandras/db-scorp";

export type EngagementMatterLoadResult =
  | { ok: true; matter: { id: string; number: string; title: string; organizationId: string | null } }
  | { ok: false; code: "matter_not_found" | "matter_forbidden" | "matter_org_mismatch" };

export async function loadEngagementMatterForUser(
  user: MatterAccessUser,
  matterId: string,
  organizationId: string | null | undefined,
): Promise<EngagementMatterLoadResult> {
  const id = matterId.trim();
  if (!id) {
    return { ok: false, code: "matter_not_found" };
  }
  const allowed = await userCanAccessMatter(user, id);
  if (!allowed) {
    return { ok: false, code: "matter_forbidden" };
  }
  const matter = await scorpDb.matter.findUnique({
    where: { id },
    select: { id: true, number: true, title: true, organizationId: true },
  });
  if (!matter) {
    return { ok: false, code: "matter_not_found" };
  }
  if (
    matter.organizationId &&
    organizationId &&
    matter.organizationId !== organizationId
  ) {
    return { ok: false, code: "matter_org_mismatch" };
  }
  return { ok: true, matter };
}

export function mergeParamsWithMatter(
  params: Record<string, unknown>,
  matter: { number: string; title: string },
  syncMatterRef: boolean,
): Record<string, unknown> {
  if (!syncMatterRef) return params;
  return applyMatterToEngagementParams(params, matter);
}