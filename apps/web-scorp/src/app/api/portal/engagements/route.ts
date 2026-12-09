import { NextResponse } from "next/server";
import {
  getTemplate,
  resolveEngagementParams,
  resolvePack,
} from "@/lib/contracts/engagements/engagement-registry";
import { canEditEngagement, canAccessEngagementTemplate } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { createEngagementDraft } from "@/lib/engagements/engagement-db";
import { canGenerateEngagements } from "@/lib/engagements/engagement-access";
import { assertEngagementOrganization } from "@/lib/engagements/engagement-org-access";
import { applyOrgToEngagementParams } from "@/lib/engagements/engagement-org-prefill";
import {
  loadEngagementMatterForUser,
  mergeParamsWithMatter,
} from "@/lib/engagements/engagement-matter-access";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(request: Request) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const url = new URL(request.url);
  const organizationId = url.searchParams.get("organizationId")?.trim() || undefined;
  const unassigned = url.searchParams.get("unassigned") === "1";
  const takeParam = url.searchParams.get("take");
  const take = Math.min(Math.max(Number(takeParam) || 100, 1), 200);

  let where: Record<string, unknown> = canGenerateEngagements(user)
    ? {}
    : { createdByUserId: user.id };

  if (unassigned) {
    if (!canGenerateEngagements(user)) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    where = { ...where, organizationId: null };
  } else if (organizationId) {
    const orgCheck = await assertEngagementOrganization(user, organizationId);
    if (!orgCheck.ok) {
      const status = orgCheck.code === "not_found" ? 404 : 403;
      return NextResponse.json({ error: orgCheck.code }, { status });
    }
    where = { ...where, organizationId };
  }

  const rows = await scorpDb.clientEngagement.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take,
    select: {
      id: true,
      templateId: true,
      status: true,
      title: true,
      clientLabel: true,
      matterId: true,
      organizationId: true,
      updatedAt: true,
      organization: { select: { displayName: true, legalName: true } },
    },
  });

  const engagements = rows.map((r) => ({
    id: r.id,
    templateId: r.templateId,
    status: r.status,
    title: r.title,
    clientLabel: r.clientLabel,
    matterId: r.matterId,
    organizationId: r.organizationId,
    orgDisplayName: r.organization?.displayName ?? null,
    orgLegalName: r.organization?.legalName ?? null,
    updatedAt: r.updatedAt,
  }));

  return NextResponse.json({ engagements });
}

export async function POST(request: Request) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  let body: {
    templateId?: string;
    packId?: string;
    matterId?: string;
    organizationId?: string;
    params?: Record<string, unknown>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  let templateId = body.templateId?.trim();
  let packParams: Record<string, unknown> | undefined;
  if (body.packId?.trim()) {
    try {
      const resolved = resolvePack(body.packId.trim());
      templateId = resolved.templateId;
      packParams = resolved.params;
    } catch {
      return NextResponse.json({ error: "unknown_pack" }, { status: 400 });
    }
  }
  if (!templateId) return NextResponse.json({ error: "template_required" }, { status: 400 });

  let organizationId = body.organizationId?.trim() || undefined;
  const matterId = body.matterId?.trim() || undefined;

  try {
    getTemplate(templateId);
  } catch {
    return NextResponse.json({ error: "unknown_template" }, { status: 400 });
  }

  if (!canAccessEngagementTemplate(user, templateId)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const template = getTemplate(templateId);
  let mergedParams = {
    ...(packParams ?? template.defaultParams),
    ...(body.params ?? {}),
  } as Record<string, unknown>;

  if (!organizationId) {
    if (!canGenerateEngagements(user)) {
      return NextResponse.json({ error: "organization_required" }, { status: 400 });
    }
  } else {
    const orgCheck = await assertEngagementOrganization(user, organizationId);
    if (!orgCheck.ok) {
      const status = orgCheck.code === "not_found" ? 404 : 403;
      return NextResponse.json({ error: orgCheck.code }, { status });
    }
    mergedParams = applyOrgToEngagementParams(orgCheck.org, mergedParams);
  }

  let resolvedMatterId: string | null = matterId ?? null;
  if (matterId) {
    const matterLoad = await loadEngagementMatterForUser(user, matterId, organizationId ?? null);
    if (!matterLoad.ok) {
      const status =
        matterLoad.code === "matter_org_mismatch"
          ? 409
          : matterLoad.code === "matter_forbidden"
            ? 403
            : 404;
      return NextResponse.json({ error: matterLoad.code }, { status });
    }
    mergedParams = mergeParamsWithMatter(mergedParams, matterLoad.matter, true);
    if (!organizationId && matterLoad.matter.organizationId) {
      const orgCheck = await assertEngagementOrganization(user, matterLoad.matter.organizationId);
      if (!orgCheck.ok) {
        const status = orgCheck.code === "not_found" ? 404 : 403;
        return NextResponse.json({ error: orgCheck.code }, { status });
      }
      organizationId = matterLoad.matter.organizationId;
      mergedParams = applyOrgToEngagementParams(orgCheck.org, mergedParams);
    }
    resolvedMatterId = matterLoad.matter.id;
  }

  const row = await createEngagementDraft({
    templateId,
    createdByUserId: user.id,
    matterId: resolvedMatterId,
    organizationId: organizationId ?? null,
    params: mergedParams,
  });

  const params = resolveEngagementParams(templateId, row.paramsJson as Record<string, unknown>);
  return NextResponse.json({ engagement: { ...row, params } });
}