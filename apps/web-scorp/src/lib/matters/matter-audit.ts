import { scorpDb } from "@khalandras/db-scorp";

export async function appendMatterAudit(
  matterId: string,
  actorUserId: string | null,
  action: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  await scorpDb.matterAuditLog.create({
    data: {
      matterId,
      actorUserId,
      action,
      metadata: metadata as object,
    },
  });
}