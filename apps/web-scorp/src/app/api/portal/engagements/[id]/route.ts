import { NextResponse } from "next/server";
import { getTemplate, resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import { canDeleteEngagement, canEditEngagement } from "@/lib/engagements/engagement-access";
import { deleteEngagementRecord } from "@/lib/engagements/engagement-delete";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { updateEngagementDraft } from "@/lib/engagements/engagement-db";
import { assertEngagementOrganization } from "@/lib/engagements/engagement-org-access";
import { applyOrgToEngagementParams } from "@/lib/engagements/engagement-org-prefill";
import { ClientEngagementStatus, scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await scorpDb.clientEngagement.findUnique({
    where: { id },
    include: {
      organization: { select: { id: true, displayName: true, legalName: true, representativeName: true } },
    },
  });
  if (!row || !canEditEngagement(user, row)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const params = resolveEngagementParams(row.templateId, row.paramsJson as Record<string, unknown>);
  return NextResponse.json({ engagement: { ...row, params } });
}

export async function PATCH(request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !canEditEngagement(user, row)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: {
    params?: Record<string, unknown>;
    status?: ClientEngagementStatus;
    matterId?: string | null;
    organizationId?: string | null;
    attachOrganizationId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (body.organizationId === null) {
    return NextResponse.json({ error: "organization_required" }, { status: 400 });
  }

  const orgIdToSet = body.attachOrganizationId?.trim() || body.organizationId?.trim();
  let paramsJson = body.params as Record<string, unknown> | undefined;
  let organizationId: string | undefined;

  if (orgIdToSet) {
    const orgCheck = await assertEngagementOrganization(user, orgIdToSet);
    if (!orgCheck.ok) {
      const status = orgCheck.code === "not_found" ? 404 : 403;
      return NextResponse.json({ error: orgCheck.code }, { status });
    }
    organizationId = orgIdToSet;
    const base =
      paramsJson ??
      (row.paramsJson as Record<string, unknown>) ??
      (getTemplate(row.templateId).defaultParams as Record<string, unknown>);
    paramsJson = applyOrgToEngagementParams(orgCheck.org, base);
  }

  const updated = await updateEngagementDraft(row, {
    ...(paramsJson ? { paramsJson } : {}),
    ...(body.status !== undefined ? { status: body.status } : {}),
    ...(body.matterId !== undefined ? { matterId: body.matterId } : {}),
    ...(organizationId !== undefined ? { organizationId } : {}),
    updatedByUserId: user.id,
  });

  const params = resolveEngagementParams(updated.templateId, updated.paramsJson as Record<string, unknown>);
  return NextResponse.json({ engagement: { ...updated, params } });
}

export async function DELETE(request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !(await canDeleteEngagement(user, row))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: { confirm?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const expected = row.title.trim();
  if (body.confirm?.trim() !== expected) {
    return NextResponse.json({ error: "confirm_mismatch", expected }, { status: 400 });
  }

  await deleteEngagementRecord(id);
  return NextResponse.json({ ok: true });
}