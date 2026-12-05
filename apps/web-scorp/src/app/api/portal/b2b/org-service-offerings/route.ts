import { NextResponse } from "next/server";
import { scorpDb } from "@khalandras/db-scorp";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { assertEngagementOrganization } from "@/lib/engagements/engagement-org-access";

export async function GET(request: Request) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const organizationId = new URL(request.url).searchParams.get("organizationId")?.trim();
  if (!organizationId) return NextResponse.json({ error: "organization_required" }, { status: 400 });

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
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  if (!body.organizationId || !body.label?.trim() || body.unitPrice == null) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const orgCheck = await assertEngagementOrganization(user, body.organizationId);
  if (!orgCheck.ok) {
    return NextResponse.json({ error: orgCheck.code }, { status: orgCheck.code === "not_found" ? 404 : 403 });
  }

  const offering = await scorpDb.orgServiceOffering.create({
    data: {
      employerOrganizationId: body.organizationId,
      label: body.label.trim(),
      description: body.description?.trim() ?? "",
      unitPrice: Math.round(Number(body.unitPrice)),
      unit: body.unit?.trim() || "forfait",
      sortOrder: body.sortOrder ?? 0,
    },
  });
  return NextResponse.json({ offering });
}