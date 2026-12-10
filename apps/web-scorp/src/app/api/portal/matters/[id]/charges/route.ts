import { NextResponse } from "next/server";
import {
  createMatterCharge,
  deleteMatterCharge,
  listMatterCharges,
  updateMatterCharge,
} from "@/lib/matters/matter-charges";
import { importChargesFromLatestAnalysis } from "@/lib/matters/import-analysis-charges";
import { computeMatterChargeScenarios } from "@/lib/matters/matter-charge-scenarios";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { MatterChargeProsecutionStatus, MatterChargeStrategy, scorpDb, SiteRole } from "@khalandras/db-scorp";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const matter = await scorpDb.matter.findUnique({
    where: { id },
    select: { legalCorpusKey: true },
  });
  const charges = await listMatterCharges(id);
  const scenarios =
    hasMinRole(user.siteRole, SiteRole.ASSISTANT)
      ? await computeMatterChargeScenarios(id, matter?.legalCorpusKey ?? null)
      : null;
  return NextResponse.json({ charges, scenarios });
}

const postSchema = z.object({
  infractionId: z.string().min(1),
  qty: z.number().int().min(1).max(99).optional(),
});

const patchSchema = z.object({
  id: z.string(),
  prosecutionStatus: z.nativeEnum(MatterChargeProsecutionStatus).optional(),
  strategy: z.nativeEnum(MatterChargeStrategy).optional(),
  retained: z.boolean().optional(),
  qty: z.number().int().min(1).max(99).optional(),
  pleaNotes: z.string().max(8000).optional(),
  trialNotes: z.string().max(8000).optional(),
  attachmentIds: z.array(z.string()).optional(),
  arrested: z.boolean().optional(),
});

export async function POST(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const body = await request.json();
  if (body?.action === "import-analysis") {
    const matter = await scorpDb.matter.findUnique({ where: { id }, select: { legalCorpusKey: true } });
    const out = await importChargesFromLatestAnalysis(id, matter?.legalCorpusKey ?? null);
    return NextResponse.json(out);
  }
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const matter = await scorpDb.matter.findUnique({ where: { id }, select: { legalCorpusKey: true } });
  try {
    const charge = await createMatterCharge(id, matter?.legalCorpusKey ?? null, parsed.data);
    return NextResponse.json({ charge });
  } catch {
    return NextResponse.json({ error: "infraction_not_found" }, { status: 400 });
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  try {
    const charge = await updateMatterCharge(id, parsed.data.id, parsed.data);
    if (!charge) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ charge });
  } catch (e) {
    if (e instanceof Error && e.message === "invalid_attachments") {
      return NextResponse.json({ error: "invalid_attachments" }, { status: 400 });
    }
    throw e;
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const chargeId = new URL(request.url).searchParams.get("chargeId");
  if (!chargeId) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const ok = await deleteMatterCharge(id, chargeId);
  if (!ok) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}