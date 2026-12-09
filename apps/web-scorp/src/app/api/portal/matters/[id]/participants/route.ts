import { NextResponse } from "next/server";
import {
  createMatterParticipant,
  listMatterParticipants,
  updateMatterParticipant,
  upsertClientPrincipal,
} from "@/lib/matters/matter-participants";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { MatterParticipantRole, SiteRole, scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const participants = await listMatterParticipants(id);
  return NextResponse.json({ participants });
}

const seedSchema = z.object({
  action: z.literal("seed-client-principal"),
  clientRecordId: z.string(),
});

const createSchema = z.object({
  role: z.nativeEnum(MatterParticipantRole),
  displayName: z.string().min(1).max(200),
  clientRecordId: z.string().optional(),
  organizationId: z.string().optional(),
  notes: z.string().max(4000).optional(),
});

const patchSchema = z.object({
  participantId: z.string(),
  role: z.nativeEnum(MatterParticipantRole).optional(),
  displayName: z.string().min(1).max(200).optional(),
  notes: z.string().max(4000).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export async function POST(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const raw = await request.json();
  const seed = seedSchema.safeParse(raw);
  if (seed.success) {
    try {
      const participant = await upsertClientPrincipal(id, seed.data.clientRecordId);
      return NextResponse.json({ participant });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "error";
      if (msg === "client_not_found") {
        return NextResponse.json({ error: msg }, { status: 400 });
      }
      throw e;
    }
  }
  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const body = parsed.data;
  try {
    const participant = await createMatterParticipant(id, body);
    return NextResponse.json({ participant });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    if (msg === "client_principal_exists") {
      return NextResponse.json({ error: msg }, { status: 409 });
    }
    if (msg === "client_not_found") {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    throw e;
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
    const participant = await updateMatterParticipant(id, parsed.data.participantId, {
      ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      ...(parsed.data.displayName !== undefined ? { displayName: parsed.data.displayName } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
    });
    if (!participant) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ participant });
  } catch (e) {
    if (e instanceof Error && e.message === "client_principal_exists") {
      return NextResponse.json({ error: e.message }, { status: 409 });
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
  const participantId = new URL(request.url).searchParams.get("participantId");
  if (!participantId) return NextResponse.json({ error: "missing_id" }, { status: 400 });
  const row = await listMatterParticipants(id).then((rows) => rows.find((r) => r.id === participantId));
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (row.role === MatterParticipantRole.CLIENT_PRINCIPAL) {
    return NextResponse.json({ error: "protected_role" }, { status: 400 });
  }
  await scorpDb.matterParticipant.delete({ where: { id: participantId } });
  return NextResponse.json({ ok: true });
}