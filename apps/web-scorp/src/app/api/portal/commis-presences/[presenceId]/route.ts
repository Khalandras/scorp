import { NextResponse } from "next/server";
import { getCommisPresenceApiUser } from "@/lib/commis/commis-api-auth";
import { assertCommisPresenceEditAccess } from "@/lib/commis/commis-presence-access";
import { patchCommisPresenceSchema } from "@/lib/commis/commis-presence-schemas";
import { revalidateCommisSurfaces } from "@/lib/commis/commis-revalidate";
import { COMMIS_DEFAULT_LOCATION } from "@/lib/commis/commis-defaults";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ presenceId: string }> };

function parseInstant(raw: string): Date | null {
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function PATCH(request: Request, ctx: Ctx) {
  const authResult = await getCommisPresenceApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { presenceId } = await ctx.params;

  await assertCommisPresenceEditAccess(user, presenceId);

  const before = await scorpDb.commisPresence.findUnique({
    where: { id: presenceId },
    select: { matterId: true, startedAt: true, actComparution: true, primaryPresenceId: true },
  });
  if (!before) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const parsed = patchCommisPresenceSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.startedAt !== undefined) {
    const d = parseInstant(parsed.data.startedAt);
    if (!d) return NextResponse.json({ error: "invalid_startedAt" }, { status: 400 });
    data.startedAt = d;
  }
  if (parsed.data.endedAt !== undefined) {
    if (parsed.data.endedAt === null) data.endedAt = null;
    else {
      const d = parseInstant(parsed.data.endedAt);
      if (!d) return NextResponse.json({ error: "invalid_endedAt" }, { status: 400 });
      data.endedAt = d;
    }
  }
  data.location = COMMIS_DEFAULT_LOCATION;
  data.unitOrAgency = null;
  if (parsed.data.agentPresent !== undefined) {
    data.agentPresent = parsed.data.agentPresent?.trim() || null;
  }
  if (before.primaryPresenceId) {
    if (
      parsed.data.actComparution !== undefined ||
      parsed.data.pleaStatus !== undefined ||
      parsed.data.trialStatus !== undefined
    ) {
      return NextResponse.json({ error: "co_counsel_billing_locked" }, { status: 400 });
    }
  }
  if (parsed.data.actComparution !== undefined) data.actComparution = parsed.data.actComparution;
  if (parsed.data.pleaStatus !== undefined) data.pleaStatus = parsed.data.pleaStatus;
  if (parsed.data.trialStatus !== undefined) data.trialStatus = parsed.data.trialStatus;
  if (parsed.data.notes !== undefined) data.notes = parsed.data.notes?.trim() || null;
  if (parsed.data.lawyerUserId !== undefined) data.lawyerUserId = parsed.data.lawyerUserId;

  const updated = await scorpDb.commisPresence.update({
    where: { id: presenceId },
    data,
    include: { lawyerUser: { include: { profile: true } } },
  });

  revalidateCommisSurfaces(updated.matterId);

  const {
    shouldSyncCommisPresenceTimelineOnPatch,
    syncCommisPresenceTimelineEvent,
    removeCommisPresenceTimelineForDay,
    syncMatterOpenedAtToSinglePresence,
  } = await import("@/lib/commis/commis-matter-timeline");

  const shouldSyncTimeline = shouldSyncCommisPresenceTimelineOnPatch(before, parsed.data);

  if (shouldSyncTimeline) {
    if (before.startedAt.getTime() !== updated.startedAt.getTime()) {
      await removeCommisPresenceTimelineForDay(updated.matterId, before.startedAt);
    }
    await syncCommisPresenceTimelineEvent({
      matterId: updated.matterId,
      startedAt: updated.startedAt,
      location: updated.location,
      createdByUserId: user.id,
    });
    if (parsed.data.startedAt !== undefined) {
      await syncMatterOpenedAtToSinglePresence(updated.matterId, updated.startedAt);
    }
  }

  return NextResponse.json({ presence: updated });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const authResult = await getCommisPresenceApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { presenceId } = await ctx.params;

  await assertCommisPresenceEditAccess(user, presenceId);

  const existing = await scorpDb.commisPresence.findUnique({
    where: { id: presenceId },
    select: { matterId: true, startedAt: true, primaryPresenceId: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  await scorpDb.commisPresence.delete({ where: { id: presenceId } });
  if (!existing.primaryPresenceId) {
    const { removeCommisPresenceTimelineForDay } = await import("@/lib/commis/commis-matter-timeline");
    await removeCommisPresenceTimelineForDay(existing.matterId, existing.startedAt);
  }
  revalidateCommisSurfaces(existing.matterId);

  return NextResponse.json({ ok: true });
}