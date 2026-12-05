import type { CommisActBillingStatus } from "@khalandras/db-scorp";
import { formatUsd } from "@/content/honoraires";
import {
  defaultCommisBaremeAmounts,
  type CommisBaremeAmounts,
} from "@/lib/commis/commis-bareme";

const DEFAULT_BAREME = defaultCommisBaremeAmounts();

export type CommisPresenceBillingInput = {
  actComparution: boolean;
  pleaStatus: CommisActBillingStatus;
  trialStatus: CommisActBillingStatus;
};

export function commisActAmount(status: CommisActBillingStatus, amount: number): number {
  return status === "YES" ? amount : 0;
}

export function commisPresenceLineTotal(
  input: CommisPresenceBillingInput,
  bareme: CommisBaremeAmounts = DEFAULT_BAREME,
): number {
  let total = 0;
  if (input.actComparution) total += bareme.comparution;
  total += commisActAmount(input.pleaStatus, bareme.plea);
  total += commisActAmount(input.trialStatus, bareme.proces);
  return total;
}

export function commisPresenceLineBreakdown(
  input: CommisPresenceBillingInput,
  bareme: CommisBaremeAmounts = DEFAULT_BAREME,
): {
  comparution: number | null;
  plea: number | null;
  trial: number | null;
  total: number;
} {
  const comparution = input.actComparution ? bareme.comparution : null;
  const plea =
    input.pleaStatus === "YES" ? bareme.plea : input.pleaStatus === "PENDING" ? null : 0;
  const trial =
    input.trialStatus === "YES" ? bareme.proces : input.trialStatus === "PENDING" ? null : 0;
  return {
    comparution,
    plea: plea === null ? null : plea,
    trial: trial === null ? null : trial,
    total: commisPresenceLineTotal(input, bareme),
  };
}

export function formatCommisAmount(n: number | null): string {
  if (n === null) return "—";
  return formatUsd(n);
}

export { DEFAULT_BAREME as commisBaremeAmounts };