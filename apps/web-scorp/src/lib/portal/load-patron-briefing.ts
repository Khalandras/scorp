import { resolveEngagementDureeSemaines } from "@/lib/contracts/engagements/engagement-params-base";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";
import { parseInKindFromEngagement } from "@/lib/portal/crm-org-snapshot";
import { refreshOverdueInstallmentStatuses } from "@/lib/engagements/refresh-installment-statuses";
import {
  ClientEngagementStatus,
  EngagementInstallmentStatus,
  OrgCrmStage,
  scorpDb,
} from "@khalandras/db-scorp";

export type PatronBriefingData = {
  treasury: {
    weekTotalCents: number;
    rows: {
      installmentId: string;
      orgId: string | null;
      orgName: string;
      label: string;
      amountCents: number | null;
      percent: string | null;
    }[];
  };
  radar: {
    id: string;
    displayName: string;
    reason: string;
    href: string;
  }[];
  barter: {
    orgName: string;
    title: string;
    quotaLabel: string;
  }[];
};

const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function startOfWeekMonday(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfWeekSunday(d: Date): Date {
  const start = startOfWeekMonday(d);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);
  return end;
}

export async function loadPatronBriefing(): Promise<PatronBriefingData> {
  await refreshOverdueInstallmentStatuses();
  const now = new Date();
  const weekStart = startOfWeekMonday(now);
  const weekEnd = endOfWeekSunday(now);

  const openInstallments = await scorpDb.engagementInstallment.findMany({
    where: {
      status: { in: [EngagementInstallmentStatus.DUE, EngagementInstallmentStatus.OVERDUE] },
    },
    include: {
      engagement: {
        select: {
          title: true,
          organizationId: true,
          organization: { select: { id: true, displayName: true } },
        },
      },
    },
    orderBy: [{ dueAt: "asc" }, { createdAt: "asc" }],
    take: 80,
  });

  const weekRows = openInstallments.filter((i) => {
    if (i.status === EngagementInstallmentStatus.OVERDUE) return true;
    if (!i.dueAt) return false;
    return i.dueAt >= weekStart && i.dueAt <= weekEnd;
  });

  let weekTotalCents = 0;
  for (const r of weekRows) {
    if (r.amountCents != null) weekTotalCents += r.amountCents;
  }

  const treasuryRows = weekRows.slice(0, 3).map((i) => ({
    installmentId: i.id,
    orgId: i.engagement.organizationId,
    orgName: i.engagement.organization?.displayName ?? i.engagement.title,
    label: i.label,
    amountCents: i.amountCents,
    percent: i.percent?.toString() ?? null,
  }));

  const orgs = await scorpDb.employerOrganization.findMany({
    where: {
      status: "ACTIVE",
      crmStage: { in: [OrgCrmStage.ACTIVE, OrgCrmStage.RENEWAL] },
    },
    select: {
      id: true,
      displayName: true,
      lastInteractionAt: true,
      clientEngagements: {
        where: { status: ClientEngagementStatus.FINAL },
        select: { finalizedAt: true, templateId: true, paramsJson: true },
      },
    },
  });

  const radar: PatronBriefingData["radar"] = [];
  for (const org of orgs) {
    const inactive =
      !org.lastInteractionAt || now.getTime() - org.lastInteractionAt.getTime() > TEN_DAYS_MS;
    let renewalSoon = false;
    for (const eng of org.clientEngagements) {
      if (!eng.finalizedAt) continue;
      const weeks = resolveEngagementDureeSemaines(eng.paramsJson as EngagementParams);
      const end = new Date(eng.finalizedAt.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);
      if (end.getTime() - now.getTime() <= SEVEN_DAYS_MS && end.getTime() > now.getTime()) {
        renewalSoon = true;
        break;
      }
    }
    if (inactive) {
      radar.push({
        id: org.id,
        displayName: org.displayName,
        reason: "Sans contact depuis plus de 10 jours",
        href: `/portal/inbox?organizationId=${encodeURIComponent(org.id)}`,
      });
    } else if (renewalSoon) {
      radar.push({
        id: org.id,
        displayName: org.displayName,
        reason: "Mandat expirant sous 7 jours",
        href: `/portal/tools/contracts/org/${encodeURIComponent(org.id)}`,
      });
    }
    if (radar.length >= 8) break;
  }

  const finalEngagements = await scorpDb.clientEngagement.findMany({
    where: { status: ClientEngagementStatus.FINAL, organizationId: { not: null } },
    select: {
      templateId: true,
      paramsJson: true,
      organization: { select: { displayName: true } },
    },
    take: 100,
  });

  const barter: PatronBriefingData["barter"] = [];
  for (const e of finalEngagements) {
    const orgName = e.organization?.displayName ?? "Structure";
    for (const b of parseInKindFromEngagement(e.templateId, e.paramsJson)) {
      barter.push({
        orgName,
        title: b.title,
        quotaLabel: b.quotaLabel,
      });
      if (barter.length >= 20) break;
    }
    if (barter.length >= 20) break;
  }

  return {
    treasury: { weekTotalCents, rows: treasuryRows },
    radar: radar.slice(0, 6),
    barter,
  };
}