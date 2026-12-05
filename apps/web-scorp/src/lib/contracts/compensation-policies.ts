import { loadCompensationPoliciesFile } from "@/lib/contracts/content-loader";

export type CompensationModel =
  | "FIXED"
  | "BASE_PLUS_PARTICIPATION"
  | "PARTICIPATION_ONLY_CAPPED";

export function defaultPolicyForSector(sectorId: string): CompensationModel {
  const file = loadCompensationPoliciesFile();
  const policy = file.defaultPolicyBySector[sectorId];
  return (policy as CompensationModel | undefined) ?? "BASE_PLUS_PARTICIPATION";
}

export function defaultParticipationClauseId(sectorId: string): string {
  const file = loadCompensationPoliciesFile();
  return file.defaultParticipationClauseBySector?.[sectorId] ?? file.defaultParticipationClause;
}

export function defaultWeeklyBaseAmount(maxAmount: number): number {
  const file = loadCompensationPoliciesFile();
  const ratio = file.defaultBaseRatioOfMax ?? 0.35;
  return Math.round(maxAmount * ratio);
}

export function remunerationBlockId(model: CompensationModel): string {
  switch (model) {
    case "BASE_PLUS_PARTICIPATION":
      return "remuneration_base_participation";
    case "PARTICIPATION_ONLY_CAPPED":
      return "remuneration_participation_capped";
    default:
      return "remuneration_fixed";
  }
}

export function weeklyAmountForDb(pay: {
  weeklyAmount: number;
  weeklyMaxAmount?: number;
}): number {
  return pay.weeklyMaxAmount ?? pay.weeklyAmount;
}