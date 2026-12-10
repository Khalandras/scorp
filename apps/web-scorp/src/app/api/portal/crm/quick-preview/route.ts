import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { assertEmployerOrgCrmAccess } from "@/lib/portal/crm-access";
import { parseInKindFromEngagement } from "@/lib/portal/crm-org-snapshot";
import { refreshOverdueInstallmentStatuses } from "@/lib/engagements/refresh-installment-statuses";
import {
  ClientEngagementStatus,
  EngagementInstallmentStatus,
  OrgRole,
  scorpDb,
} from "@khalandras/db-scorp";

export async function GET(request: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const orgId = new URL(request.url).searchParams.get("orgId")?.trim();
  if (!orgId) {
    return NextResponse.json({ error: "missing_org_id" }, { status: 400 });
  }

  try {
    await assertEmployerOrgCrmAccess(user, orgId);
  } catch {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  await refreshOverdueInstallmentStatuses();

  const org = await scorpDb.employerOrganization.findUnique({
    where: { id: orgId },
    include: {
      ownerUser: { include: { profile: true } },
      members: {
        where: { orgRole: OrgRole.CO_OWNER, status: "ACTIVE" },
        include: { user: { include: { profile: true } } },
      },
    },
  });
  if (!org) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const [installments, engagements, logs, threads] = await Promise.all([
    scorpDb.engagementInstallment.findMany({
      where: {
        status: { in: [EngagementInstallmentStatus.DUE, EngagementInstallmentStatus.OVERDUE] },
        engagement: { organizationId: orgId },
      },
      orderBy: [{ dueAt: "asc" }, { sortOrder: "asc" }],
      take: 12,
      include: { engagement: { select: { title: true } } },
    }),
    scorpDb.clientEngagement.findMany({
      where: { organizationId: orgId, status: ClientEngagementStatus.FINAL },
      select: { templateId: true, paramsJson: true, title: true },
    }),
    scorpDb.crmInteractionLog.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { author: { include: { profile: true } } },
    }),
    scorpDb.inboxThread.findMany({
      where: { organizationId: orgId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, title: true, status: true, updatedAt: true },
    }),
  ]);

  const inKind = engagements.flatMap((e) =>
    parseInKindFromEngagement(e.templateId, e.paramsJson).map((b) => ({
      engagementTitle: e.title,
      title: b.title,
      quotaLabel: b.quotaLabel,
    })),
  );

  const patronName =
    org.ownerUser?.profile?.displayName ?? org.ownerUser?.discordUsername ?? null;
  const coOwners = org.members.map(
    (m) => m.user.profile?.displayName ?? m.user.discordUsername ?? "Membre",
  );

  return NextResponse.json({
    org: {
      id: org.id,
      displayName: org.displayName,
      legalName: org.legalName,
      representativeName: org.representativeName,
      crmStage: org.crmStage,
      accountTier: org.accountTier,
      lastInteractionAt: org.lastInteractionAt?.toISOString() ?? null,
    },
    patronName,
    coOwners,
    installments: installments.map((i) => ({
      id: i.id,
      label: i.label,
      status: i.status,
      dueAt: i.dueAt?.toISOString() ?? null,
      amountCents: i.amountCents,
      percent: i.percent?.toString() ?? null,
      engagementTitle: i.engagement.title,
    })),
    inKind,
    logs: logs.map((l) => ({
      id: l.id,
      kind: l.kind,
      summary: l.summary,
      createdAt: l.createdAt.toISOString(),
      authorName: l.author.profile?.displayName ?? l.author.discordUsername ?? "Cabinet",
    })),
    threads: threads.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      updatedAt: t.updatedAt.toISOString(),
    })),
    dossierHref: `/portal/tools/contracts/org/${encodeURIComponent(orgId)}`,
  });
}