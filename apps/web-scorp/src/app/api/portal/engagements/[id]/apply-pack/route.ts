import { NextResponse } from "next/server";
import { resolvePack, resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import type { EngagementLineItem, InKindBenefit } from "@/lib/contracts/engagements/engagement-params-base";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { updateEngagementDraft } from "@/lib/engagements/engagement-db";
import { ClientEngagementStatus, scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";

type RouteCtx = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  packId: z.string().min(1),
  mode: z.enum(["merge", "replace_financials"]).default("merge"),
  confirmOverwrite: z.boolean().optional(),
});

function mergeLineItems(
  existing: EngagementLineItem[],
  incoming: EngagementLineItem[],
  replace: boolean,
): EngagementLineItem[] {
  if (replace) return incoming;
  const ids = new Set(existing.map((r) => r.id));
  const added = incoming.filter((r) => !ids.has(r.id));
  return [...existing, ...added];
}

export async function POST(request: Request, ctx: RouteCtx) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await scorpDb.clientEngagement.findUnique({ where: { id } });
  if (!row || !canEditEngagement(user, row)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (row.status !== ClientEngagementStatus.DRAFT && row.status !== ClientEngagementStatus.NEGOTIATING) {
    return NextResponse.json({ error: "status_locked" }, { status: 409 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  let packResolved: ReturnType<typeof resolvePack>;
  try {
    packResolved = resolvePack(parsed.data.packId);
  } catch {
    return NextResponse.json({ error: "unknown_pack" }, { status: 400 });
  }

  if (packResolved.templateId !== row.templateId) {
    return NextResponse.json({ error: "template_mismatch" }, { status: 409 });
  }

  const current = resolveEngagementParams(row.templateId, row.paramsJson as Record<string, unknown>);
  const lineItems = (current.lineItems ?? []) as EngagementLineItem[];
  const inKind = (current.inKindBenefits ?? []) as InKindBenefit[];
  const hasFinancial = lineItems.length > 0 || inKind.length > 0;

  if (hasFinancial && !parsed.data.confirmOverwrite && parsed.data.mode === "replace_financials") {
    return NextResponse.json({ error: "confirm_required" }, { status: 409 });
  }

  const packParams = packResolved.params;
  const replaceFin = parsed.data.mode === "replace_financials";
  const packModules =
    packParams.modules && typeof packParams.modules === "object"
      ? (packParams.modules as Record<string, boolean>)
      : {};
  const currentModules = (current.modules ?? {}) as Record<string, boolean>;

  const nextParams: Record<string, unknown> = {
    ...current,
    modules: { ...currentModules, ...packModules },
  };

  if (Array.isArray(packParams.lineItems)) {
    nextParams.lineItems = mergeLineItems(
      lineItems,
      packParams.lineItems as EngagementLineItem[],
      replaceFin,
    );
  }
  if (Array.isArray(packParams.inKindBenefits)) {
    const incoming = packParams.inKindBenefits as InKindBenefit[];
    if (replaceFin) {
      nextParams.inKindBenefits = incoming;
    } else {
      const ids = new Set(inKind.map((r) => r.id));
      nextParams.inKindBenefits = [...inKind, ...incoming.filter((r) => !ids.has(r.id))];
    }
  }
  if (Array.isArray(packParams.paymentSchedule) && replaceFin) {
    nextParams.paymentSchedule = packParams.paymentSchedule;
  }

  const updated = await updateEngagementDraft(row, {
    paramsJson: nextParams,
    updatedByUserId: user.id,
  });
  const params = resolveEngagementParams(updated.templateId, updated.paramsJson as Record<string, unknown>);
  return NextResponse.json({ engagement: { ...updated, params } });
}