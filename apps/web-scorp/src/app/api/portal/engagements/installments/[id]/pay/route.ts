import { NextResponse } from "next/server";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { generatePaymentReceiptJpeg } from "@/lib/engagements/receipt-render";
import { createCrmInteraction } from "@/lib/portal/crm-interactions";
import { hasMinRole, requireUser } from "@/lib/session";
import {
  CrmInteractionKind,
  EngagementInstallmentStatus,
  SiteRole,
  scorpDb,
} from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.MANAGER) && !user.isCeo) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const installment = await scorpDb.engagementInstallment.findUnique({
    where: { id },
    include: { engagement: true },
  });
  if (!installment) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!canEditEngagement(user, installment.engagement)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  await scorpDb.engagementInstallment.update({
    where: { id },
    data: {
      status: EngagementInstallmentStatus.PAID,
      paidAt: new Date(),
      markedByUserId: user.id,
    },
  });

  if (installment.engagement.organizationId) {
    await createCrmInteraction({
      authorUserId: user.id,
      organizationId: installment.engagement.organizationId,
      kind: CrmInteractionKind.PAYMENT,
      summary: `Encaissement · ${installment.label}`,
    });
  }

  const receipt = await generatePaymentReceiptJpeg(id, user.id);
  if ("error" in receipt) {
    return NextResponse.json({ ok: true, receipt: null });
  }

  return NextResponse.json({
    ok: true,
    receiptJpegUrl: `/api/portal/engagements/installments/${encodeURIComponent(id)}/receipt/jpeg`,
  });
}