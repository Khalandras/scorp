import { hasMinRole } from "@/lib/site-role";
import { SiteRole, scorpDb, type User } from "@khalandras/db-scorp";

export async function acknowledgeModerationLog(
  logId: string,
  actor: Pick<User, "id" | "siteRole" | "isCeo" | "khandralasModerator">,
): Promise<{ ok: true } | { error: "forbidden" | "not_found" }> {
  if (!hasMinRole(actor.siteRole, SiteRole.MANAGER) && !actor.isCeo && !actor.khandralasModerator) {
    return { error: "forbidden" };
  }
  const log = await scorpDb.moderationLog.findUnique({
    where: { id: logId },
    select: { id: true, acknowledgedAt: true },
  });
  if (!log) return { error: "not_found" };
  if (log.acknowledgedAt) return { ok: true };

  await scorpDb.moderationLog.update({
    where: { id: logId },
    data: { acknowledgedAt: new Date(), acknowledgedByUserId: actor.id },
  });
  return { ok: true };
}

export async function countUnacknowledgedSelfServiceOrgs(): Promise<number> {
  return scorpDb.moderationLog.count({
    where: {
      action: "employer_org_self_created",
      acknowledgedAt: null,
    },
  });
}