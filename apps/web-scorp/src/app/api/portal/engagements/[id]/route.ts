import { NextResponse } from "next/server";
import { getTemplate, resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import { canDeleteEngagement, canEditEngagement } from "@/lib/engagements/engagement-access";
import { deleteEngagementRecord } from "@/lib/engagements/engagement-delete";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { updateEngagementDraft } from "@/lib/engagements/engagement-db";
import { assertEngagementOrganization } from "@/lib/engagements/engagement-org-access";
import { applyOrgToEngagementParams } from "@/lib/engagements/engagement-org-prefill";
import {
  loadEngagementMatterForUser,
  mergeParamsWithMatter,
} from "@/lib/engagements/engagement-matter-access";
import { assertEngagementPublishable, EngagementPublishError } from "@/lib/engagements/engagement-publish-validation";
import { publicHostedEngagementJpegUrl } from "@/lib/engagements/engagement-hosted-jpeg";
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
  const hostedPublicUrl = row.hostedAssetId ? publicHostedEngagementJpegUrl(row.hostedAssetId) : null;
  return NextResponse.json({ engagement: { ...row, params, hostedPublicUrl } });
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
    syncMatterRef?: boolean;
    clientUpdatedAt?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (row.status === ClientEngagementStatus.FINAL && body.params !== undefined) {
    return NextResponse.json({ error: "engagement_finalized" }, { status: 409 });
  }

  if (body.clientUpdatedAt) {
    const clientTs = new Date(body.clientUpdatedAt).getTime();
    const serverTs = row.updatedAt.getTime();
    if (!Number.isNaN(clientTs) && clientTs !== serverTs) {
      const params = resolveEngagementParams(row.templateId, row.paramsJson as Record<string, unknown>);
      return NextResponse.json(
        { error: "stale_draft", engagement: { ...row, params } },
        { status: 409 },
      );
    }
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

  let matterIdPatch = body.matterId;
  const effectiveOrgId =
    organizationId ?? body.organizationId?.trim() ?? row.organizationId ?? undefined;
  if (body.matterId !== undefined && body.matterId !== null) {
    const matterLoad = await loadEngagementMatterForUser(user, body.matterId, effectiveOrgId);
    if (!matterLoad.ok) {
      const status =
        matterLoad.code === "matter_org_mismatch"
          ? 409
          : matterLoad.code === "matter_forbidden"
            ? 403
            : 404;
      return NextResponse.json({ error: matterLoad.code }, { status });
    }
    const syncRef = body.syncMatterRef !== false;
    const base =
      paramsJson ?? (row.paramsJson as Record<string, unknown>);
    paramsJson = mergeParamsWithMatter(base, matterLoad.matter, syncRef);
    matterIdPatch = matterLoad.matter.id;
  }

  if (body.status === ClientEngagementStatus.FINAL) {
    const revisionCount = await scorpDb.clientEngagementRevision.count({
      where: { engagementId: id },
    });
    if (revisionCount < 1) {
      return NextResponse.json({ error: "revision_required" }, { status: 400 });
    }
    const publishParams = resolveEngagementParams(
      row.templateId,
      (paramsJson ?? row.paramsJson) as Record<string, unknown>,
    );
    try {
      assertEngagementPublishable(publishParams);
    } catch (e) {
      if (e instanceof EngagementPublishError) {
        return NextResponse.json({ error: e.code, message: e.message }, { status: 400 });
      }
      throw e;
    }
  }

  const updated = await updateEngagementDraft(row, {
    ...(paramsJson ? { paramsJson } : {}),
    ...(body.status !== undefined ? { status: body.status } : {}),
    ...(matterIdPatch !== undefined ? { matterId: matterIdPatch } : {}),
    ...(organizationId !== undefined ? { organizationId } : {}),
    updatedByUserId: user.id,
  });

  const params = resolveEngagementParams(updated.templateId, updated.paramsJson as Record<string, unknown>);
  const hostedPublicUrl = updated.hostedAssetId
    ? publicHostedEngagementJpegUrl(updated.hostedAssetId)
  : null;
  return NextResponse.json({ engagement: { ...updated, params, hostedPublicUrl } });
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