import type { PaymentScheduleInstallment } from "@/lib/contracts/engagements/engagement-params-base";

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeInstallmentDueAt(
  finalizedAt: Date,
  line: PaymentScheduleInstallment,
  sortIndex: number,
): Date | null {
  const base = finalizedAt.getTime();

  switch (line.dueRule) {
    case "on_sign":
      return new Date(base);
    case "days_after_sign": {
      const offset = line.dueOffset ?? 0;
      return new Date(base + offset * DAY_MS);
    }
    case "weekly":
      return new Date(base + sortIndex * 7 * DAY_MS);
    case "monthly":
      return new Date(base + sortIndex * 30 * DAY_MS);
    case "custom":
    default:
      return line.dueOffset != null ? new Date(base + line.dueOffset * DAY_MS) : null;
  }
}