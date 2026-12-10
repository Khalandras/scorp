import { resolveEngagementDureeSemaines } from "@/lib/contracts/engagements/engagement-params-base";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import { EngagementInstallmentStatus, OrgCrmStage } from "@khalandras/db-scorp";

export type OrgHealthStatus = "green" | "orange" | "red";

const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export type OrgHealthInstallment = {
  status: EngagementInstallmentStatus;
  dueAt: Date | null;
};

export type OrgHealthEngagement = {
  status: string;
  finalizedAt: Date | null;
  paramsJson: unknown;
};

export type OrgHealthInput = {
  crmStage: OrgCrmStage;
  lastInteractionAt: Date | null;
  installments: OrgHealthInstallment[];
  finalEngagements: OrgHealthEngagement[];
};

function engagementExpiresWithin7Days(eng: OrgHealthEngagement, now: Date): boolean {
  if (eng.status !== "FINAL" || !eng.finalizedAt) return false;
  const weeks = resolveEngagementDureeSemaines(eng.paramsJson as EngagementParams);
  const end = new Date(eng.finalizedAt.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);
  return end.getTime() - now.getTime() <= SEVEN_DAYS_MS && end.getTime() > now.getTime();
}

function isInactive(lastInteractionAt: Date | null, now: Date): boolean {
  if (!lastInteractionAt) return true;
  return now.getTime() - lastInteractionAt.getTime() > TEN_DAYS_MS;
}

export function computeOrgHealthStatus(input: OrgHealthInput, now = new Date()): {
  status: OrgHealthStatus;
  hint: string;
} {
  const { crmStage, lastInteractionAt, installments, finalEngagements } = input;

  for (const inst of installments) {
    if (inst.status === EngagementInstallmentStatus.OVERDUE) {
      return { status: "red", hint: "Échéance en retard" };
    }
    if (
      inst.status === EngagementInstallmentStatus.DUE &&
      inst.dueAt &&
      inst.dueAt.getTime() < now.getTime() - FOURTEEN_DAYS_MS
    ) {
      return { status: "red", hint: "Retard de paiement supérieur à 14 jours" };
    }
  }

  if (
    crmStage === OrgCrmStage.PROPOSAL ||
    crmStage === OrgCrmStage.CONTACTED ||
    crmStage === OrgCrmStage.RENEWAL
  ) {
    return { status: "orange", hint: "Pipeline ou renouvellement en cours" };
  }

  if (finalEngagements.some((e) => engagementExpiresWithin7Days(e, now))) {
    return { status: "orange", hint: "Mandat expirant sous 7 jours" };
  }

  if (isInactive(lastInteractionAt, now)) {
    return { status: "orange", hint: "Aucun contact depuis plus de 10 jours" };
  }

  return { status: "green", hint: "Partenaire actif et à jour" };
}