/**
 * Recalcule dueAt sur les tranches existantes (mandats FINAL) puis passe les retards en OVERDUE.
 * Usage : SCORP_DATABASE_URL=... npx tsx scripts/scorp-law/backfill-engagement-installment-due-at.ts
 */
import { resolveEngagementParams } from "../../apps/web-scorp/src/lib/contracts/engagements/engagement-registry";
import type { EngagementParams } from "../../apps/web-scorp/src/lib/contracts/engagements/engagement-params-base";
import { computeInstallmentDueAt } from "../../apps/web-scorp/src/lib/engagements/engagement-due-dates";
import { refreshOverdueInstallmentStatuses } from "../../apps/web-scorp/src/lib/engagements/refresh-installment-statuses";
import { ClientEngagementStatus, scorpDb } from "@khalandras/db-scorp";

async function main() {
  const engagements = await scorpDb.clientEngagement.findMany({
    where: { status: ClientEngagementStatus.FINAL },
    include: {
      installments: { orderBy: { sortOrder: "asc" } },
    },
  });

  let updated = 0;
  for (const eng of engagements) {
    if (!eng.finalizedAt || eng.installments.length === 0) continue;
    const params = resolveEngagementParams(
      eng.templateId,
      eng.paramsJson as Record<string, unknown>,
    ) as EngagementParams;
    const schedule = params.paymentSchedule ?? [];
    for (const inst of eng.installments) {
      if (inst.dueAt != null) continue;
      const line = schedule[inst.sortOrder];
      if (!line) continue;
      const dueAt = computeInstallmentDueAt(eng.finalizedAt, line, inst.sortOrder);
      await scorpDb.engagementInstallment.update({
        where: { id: inst.id },
        data: { dueAt },
      });
      updated += 1;
    }
  }

  const overdue = await refreshOverdueInstallmentStatuses();
  console.log(`dueAt recalculés: ${updated}, lignes OVERDUE: ${overdue}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });