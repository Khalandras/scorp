import { NextResponse } from "next/server";
import { OrgServiceOfferingApprovalStatus, scorpDb } from "@khalandras/db-scorp";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { canPickCounterpartyCatalog } from "@/lib/b2b/b2b-access";
import { assertEngagementOrganization } from "@/lib/engagements/engagement-org-access";
import { parseOrgOfferingBody } from "@/lib/b2b/org-offering-line";

export async function GET(request: Request) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const url = new URL(request.url);
  const organizationId = url.searchParams.get("organizationId")?.trim();
  const counterpartyForAgreementId = url.searchParams.get("counterpartyForAgreementId")?.trim();
  if (!organizationId) return NextResponse.json({ error: "organization_required" }, { status: 400 });

  if (counterpartyForAgreementId) {
    const allowed = await canPickCounterpartyCatalog(user, counterpartyForAgreementId, organizationId);
    if (!allowed) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const offerings = await scorpDb.orgServiceOffering.findMany({
      where: {
        employerOrganizationId: organizationId,
        active: true,
        approvalStatus: OrgServiceOfferingApprovalStatus.APPROVED,
      },
      orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    });
    return NextResponse.json({ offerings });
  }

  const orgCheck = await assertEngagementOrganization(user, organizationId);
  if (!orgCheck.ok) {
    return NextResponse.json({ error: orgCheck.code }, { status: orgCheck.code === "not_found" ? 404 : 403 });
  }

  const offerings = await scorpDb.orgServiceOffering.findMany({
    where: { employerOrganizationId: organizationId },
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
  });
  return NextResponse.json({ offerings });
}

export async function POST(request: Request) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  let body: {
    organizationId?: string;
    label?: string;
    description?: string;
    unitPrice?: number;
    unit?: string;
    sortOrder?: number;
    lineType?: string;
    termsJson?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  if (!body.organizationId) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const parsed = parseOrgOfferingBody(body);
  if (!parsed.ok) {
    if (body.unitPrice == null && !body.lineType) {
      return NextResponse.json({ error: "missing_fields" }, { status: 400 });
    }
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const orgCheck = await assertEngagementOrganization(user, body.organizationId);
  if (!orgCheck.ok) {
    return NextResponse.json({ error: orgCheck.code }, { status: orgCheck.code === "not_found" ? 404 : 403 });
  }

  const offering = await scorpDb.orgServiceOffering.create({
    data: {
      employerOrganizationId: body.organizationId,
      label: parsed.data.label,
      description: parsed.data.description,
      lineType: parsed.data.lineType,
      termsJson: parsed.data.termsJson ?? undefined,
      unitPrice: parsed.data.unitPrice,
      unit: parsed.data.unit,
      sortOrder: body.sortOrder ?? 0,
    },
  });
  return NextResponse.json({ offering });
}