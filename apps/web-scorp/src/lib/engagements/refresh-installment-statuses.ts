import { EngagementInstallmentStatus, scorpDb } from "@khalandras/db-scorp";

/** Passe les lignes DUE dont la date est dépassée en OVERDUE. */
export async function refreshOverdueInstallmentStatuses(now = new Date()): Promise<number> {
  const result = await scorpDb.engagementInstallment.updateMany({
    where: {
      status: EngagementInstallmentStatus.DUE,
      dueAt: { lt: now },
    },
    data: { status: EngagementInstallmentStatus.OVERDUE },
  });
  return result.count;
}