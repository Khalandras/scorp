import { resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import { computeInstallmentDueAt } from "@/lib/engagements/engagement-due-dates";
import { scorpDb } from "@khalandras/db-scorp";

/** Recrée les lignes d'échéancier à partir du mandat publié (idempotent si déjà présentes). */
export async function syncEngagementInstallmentsFromParams(engagementId: string): Promise<void> {
  const row = await scorpDb.clientEngagement.findUnique({ where: { id: engagementId } });
  if (!row) return;
  const existing = await scorpDb.engagementInstallment.count({ where: { engagementId } });
  if (existing > 0) return;

  const params = resolveEngagementParams(row.templateId, row.paramsJson as Record<string, unknown>) as EngagementParams;
  const schedule = params.paymentSchedule ?? [];
  if (schedule.length === 0) return;

  const finalizedAt = row.finalizedAt ?? new Date();

  await scorpDb.engagementInstallment.createMany({
    data: schedule.map((line, index) => ({
      engagementId,
      sortOrder: index,
      label: line.label.trim(),
      dueAt: computeInstallmentDueAt(finalizedAt, line, index),
      amountCents: line.kind === "fixed" ? Math.round(line.value * 100) : null,
      percent: line.kind === "percent" ? line.value : null,
      inKindDescription: line.dueLabel?.trim() || null,
    })),
  });
}