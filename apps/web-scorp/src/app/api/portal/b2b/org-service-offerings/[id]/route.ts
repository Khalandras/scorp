import { NextResponse } from "next/server";
import { OrgServiceOfferingApprovalStatus, scorpDb } from "@khalandras/db-scorp";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { assertEngagementOrganization } from "@/lib/engagements/engagement-org-access";
import { parseOrgOfferingBody } from "@/lib/b2b/org-offering-line";

type Params = { params: Promise<{ id: string }> };

async function assertOfferingAccess(user: Parameters<typeof assertEngagementOrganization>[0], offeringId: string) {
  const offering = await scorpDb.orgServiceOffering.findUnique({ where: { id: offeringId } });
  if (!offering) return { error: "not_found" as const };
  const orgCheck = await assertEngagementOrganization(user, offering.employerOrganizationId);
  if (!orgCheck.ok) return { error: orgCheck.code === "not_found" ? "not_found" as const : "forbidden" as const };
  return { offering };
}

export async function PATCH(request: Request, { params }: Params) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await params;

  const access = await assertOfferingAccess(user, id);
  if ("error" in access) {
    return NextResponse.json({ error: access.error }, { status: access.error === "not_found" ? 404 : 403 });
  }

  let body: {
    label?: string;
    description?: string;
    unitPrice?: number;
    unit?: string;
    active?: boolean;
    sortOrder?: number;
    lineType?: string;
    termsJson?: unknown;
    action?: "submit_cabinet";
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (body.action === "submit_cabinet") {
    if (
      access.offering.approvalStatus !== OrgServiceOfferingApprovalStatus.DRAFT &&
      access.offering.approvalStatus !== OrgServiceOfferingApprovalStatus.REJECTED
    ) {
      return NextResponse.json({ error: "invalid_status" }, { status: 400 });
    }
    const offering = await scorpDb.orgServiceOffering.update({
      where: { id },
      data: {
        approvalStatus: OrgServiceOfferingApprovalStatus.PENDING_CABINET,
        submittedAt: new Date(),
        rejectionNote: null,
      },
    });
    return NextResponse.json({ offering });
  }

  const data: Record<string, unknown> = {};
  if (body.label != null) data.label = body.label.trim();
  if (body.description != null) data.description = body.description.trim();
  if (body.unit != null) data.unit = body.unit.trim() || "forfait";
  if (body.active != null) data.active = body.active;
  if (body.sortOrder != null) data.sortOrder = body.sortOrder;

  const touchesPricing =
    body.lineType != null || body.termsJson != null || body.unitPrice != null || body.label != null;
  if (touchesPricing) {
    const merged = {
      label: (body.label ?? access.offering.label) as string,
      description: (body.description ?? access.offering.description) as string,
      unitPrice: body.unitPrice ?? access.offering.unitPrice,
      unit: (body.unit ?? access.offering.unit) as string,
      lineType: (body.lineType ?? access.offering.lineType) as string,
      termsJson: body.termsJson ?? access.offering.termsJson,
    };
    const parsed = parseOrgOfferingBody(merged);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    data.label = parsed.data.label;
    data.description = parsed.data.description;
    data.lineType = parsed.data.lineType;
    data.unitPrice = parsed.data.unitPrice;
    data.termsJson = parsed.data.termsJson;
    data.unit = parsed.data.unit;
  }

  if (
    Object.keys(data).length > 0 &&
    access.offering.approvalStatus === OrgServiceOfferingApprovalStatus.APPROVED
  ) {
    data.approvalStatus = OrgServiceOfferingApprovalStatus.DRAFT;
    data.approvedAt = null;
    data.approvedByUserId = null;
  }

  const offering = await scorpDb.orgServiceOffering.update({
    where: { id },
    data,
  });
  return NextResponse.json({ offering });
}

export async function DELETE(_request: Request, { params }: Params) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await params;

  const access = await assertOfferingAccess(user, id);
  if ("error" in access) {
    return NextResponse.json({ error: access.error }, { status: access.error === "not_found" ? 404 : 403 });
  }

  await scorpDb.orgServiceOffering.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}