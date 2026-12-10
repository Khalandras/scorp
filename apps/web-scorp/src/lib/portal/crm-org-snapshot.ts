import { computeOrgHealthStatus, type OrgHealthStatus } from "@/lib/portal/crm-health";
import type { InKindBenefit } from "@/lib/contracts/engagements/engagement-params-base";
import { resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import {
  ClientEngagementStatus,
  EngagementInstallmentStatus,
  type OrgAccountTier,
  type OrgCrmStage,
  scorpDb,
} from "@khalandras/db-scorp";

export type CrmOrgCardSnapshot = {
  crmStage: OrgCrmStage;
  accountTier: OrgAccountTier;
  lastInteractionAt: Date | null;
  healthStatus: OrgHealthStatus;
  healthHint: string;
  openInstallmentCount: number;
  hasFinalMandate: boolean;
};

export type CrmOrgSnapshots = Map<string, CrmOrgCardSnapshot>;

export async function loadCrmOrgSnapshots(orgIds: string[]): Promise<CrmOrgSnapshots> {
  const map: CrmOrgSnapshots = new Map();
  if (orgIds.length === 0) return map;

  const orgs = await scorpDb.employerOrganization.findMany({
    where: { id: { in: orgIds } },
    select: {
      id: true,
      crmStage: true,
      accountTier: true,
      lastInteractionAt: true,
    },
  });

  const installments = await scorpDb.engagementInstallment.findMany({
    where: {
      status: {
        in: [EngagementInstallmentStatus.DUE, EngagementInstallmentStatus.OVERDUE],
      },
      engagement: { organizationId: { in: orgIds } },
    },
    select: {
      status: true,
      dueAt: true,
      engagement: { select: { organizationId: true } },
    },
  });

  const engagements = await scorpDb.clientEngagement.findMany({
    where: { organizationId: { in: orgIds } },
    select: {
      organizationId: true,
      status: true,
      finalizedAt: true,
      templateId: true,
      paramsJson: true,
    },
  });

  const installmentsByOrg = new Map<string, typeof installments>();
  for (const inst of installments) {
    const oid = inst.engagement.organizationId;
    if (!oid) continue;
    const list = installmentsByOrg.get(oid) ?? [];
    list.push(inst);
    installmentsByOrg.set(oid, list);
  }

  const engagementsByOrg = new Map<string, typeof engagements>();
  for (const eng of engagements) {
    if (!eng.organizationId) continue;
    const list = engagementsByOrg.get(eng.organizationId) ?? [];
    list.push(eng);
    engagementsByOrg.set(eng.organizationId, list);
  }

  const now = new Date();
  for (const org of orgs) {
    const orgInstallments = installmentsByOrg.get(org.id) ?? [];
    const orgEngagements = engagementsByOrg.get(org.id) ?? [];
    const finalEngagements = orgEngagements.filter((e) => e.status === ClientEngagementStatus.FINAL);
    const { status, hint } = computeOrgHealthStatus(
      {
        crmStage: org.crmStage,
        lastInteractionAt: org.lastInteractionAt,
        installments: orgInstallments.map((i) => ({ status: i.status, dueAt: i.dueAt })),
        finalEngagements: finalEngagements.map((e) => ({
          status: e.status,
          finalizedAt: e.finalizedAt,
          paramsJson: e.paramsJson,
        })),
      },
      now,
    );

    map.set(org.id, {
      crmStage: org.crmStage,
      accountTier: org.accountTier,
      lastInteractionAt: org.lastInteractionAt,
      healthStatus: status,
      healthHint: hint,
      openInstallmentCount: orgInstallments.length,
      hasFinalMandate: finalEngagements.length > 0,
    });
  }

  return map;
}

export function parseInKindFromEngagement(
  templateId: string,
  paramsJson: unknown,
): InKindBenefit[] {
  const params = resolveEngagementParams(templateId, paramsJson as Record<string, unknown>);
  return params.inKindBenefits ?? [];
}