import { NextResponse } from "next/server";
import { refreshOverdueInstallmentStatuses } from "@/lib/engagements/refresh-installment-statuses";
import { hasMinRole, requireUser } from "@/lib/session";
import { EngagementInstallmentStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function GET() {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.MANAGER) && !user.isCeo) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  await refreshOverdueInstallmentStatuses();

  const rows = await scorpDb.engagementInstallment.findMany({
    where: {
      status: { in: [EngagementInstallmentStatus.DUE, EngagementInstallmentStatus.OVERDUE] },
    },
    orderBy: [{ dueAt: "asc" }, { createdAt: "asc" }],
    take: 80,
    include: {
      engagement: { select: { id: true, title: true, organizationId: true } },
    },
  });

  const items = rows.map((r) => ({
    id: r.id,
    label: r.label,
    status: r.status,
    dueAt: r.dueAt?.toISOString() ?? null,
    amountCents: r.amountCents,
    percent: r.percent?.toString() ?? null,
    engagementId: r.engagementId,
    engagementTitle: r.engagement.title,
    organizationId: r.engagement.organizationId,
  }));

  return NextResponse.json({ items });
}