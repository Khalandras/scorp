import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import {
  grossPackageTotalFromParams,
  inKindDeductedTotal,
  paymentSchedulePercentSum,
  type PaymentScheduleInstallment,
} from "@/lib/contracts/engagements/engagement-params-base";

export type EngagementPublishErrorCode =
  | "payment_schedule_percent"
  | "financial_incoherent";

export class EngagementPublishError extends Error {
  readonly code: EngagementPublishErrorCode;

  constructor(code: EngagementPublishErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export function assertEngagementPublishable(params: EngagementParams): void {
  const schedule = (params.paymentSchedule ?? []) as PaymentScheduleInstallment[];
  const hasPercent = schedule.some((r) => r.kind === "percent");
  if (hasPercent) {
    const sum = paymentSchedulePercentSum(params);
    if (Math.abs(sum - 100) > 0.01) {
      throw new EngagementPublishError(
        "payment_schedule_percent",
        `Échéancier : total des pourcentages = ${sum} % (attendu 100 %).`,
      );
    }
  }
  const netBeforeClamp =
    grossPackageTotalFromParams(params) - inKindDeductedTotal(params);
  if (netBeforeClamp < 0) {
    throw new EngagementPublishError(
      "financial_incoherent",
      "Le net financier est négatif après déduction des contreparties en nature.",
    );
  }
}

export function balancePaymentSchedulePercents(
  schedule: PaymentScheduleInstallment[],
): PaymentScheduleInstallment[] {
  const next = schedule.map((r) => ({ ...r }));
  const percentIndexes = next
    .map((r, i) => (r.kind === "percent" ? i : -1))
    .filter((i) => i >= 0);
  if (percentIndexes.length === 0) return next;
  const sum = percentIndexes.reduce((s, i) => s + Number(next[i].value), 0);
  const delta = 100 - sum;
  const last = percentIndexes[percentIndexes.length - 1];
  next[last] = {
    ...next[last],
    value: Math.max(0, Number(next[last].value) + delta),
  };
  return next;
}