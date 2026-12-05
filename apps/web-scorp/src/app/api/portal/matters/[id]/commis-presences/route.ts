import { NextResponse } from "next/server";
import { getCommisPresenceApiUser } from "@/lib/commis/commis-api-auth";
import {
  assertCommisPresenceMatterAccess,
  assertCommisMatter,
} from "@/lib/commis/commis-presence-access";
import { createCommisPresenceSchema } from "@/lib/commis/commis-presence-schemas";
import { syncCommisPresenceTimelineEvent } from "@/lib/commis/commis-matter-timeline";
import { revalidateCommisSurfaces } from "@/lib/commis/commis-revalidate";
import { assertMatterAccess } from "@/lib/matter-access";
import { COMMIS_DEFAULT_LOCATION } from "@/lib/commis/commis-defaults";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

function parseInstant(raw: string): Date | null {
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(_request: Request, ctx: Ctx) {
  const authResult = await getCommisPresenceApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id: matterId } = await ctx.params;

  await assertMatterAccess(user, matterId);
  await assertCommisMatter(matterId);

  const presences = await scorpDb.commisPresence.findMany({
    where: { matterId },
    orderBy: { startedAt: "desc" },
    include: {
      lawyerUser: { include: { profile: true } },
    },
  });

  return NextResponse.json({ presences });
}

export async function POST(request: Request, ctx: Ctx) {
  const authResult = await getCommisPresenceApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id: matterId } = await ctx.params;

  await assertCommisPresenceMatterAccess(user, matterId);

  const parsed = createCommisPresenceSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const lawyerUserId = parsed.data.lawyerUserId ?? user.id;
  if (lawyerUserId !== user.id) {
    const target = await scorpDb.user.findUnique({
      where: { id: lawyerUserId },
      select: { id: true, siteRole: true, isBanned: true },
    });
    if (!target || target.isBanned) {
      return NextResponse.json({ error: "invalid_lawyer" }, { status: 400 });
    }
  }

  if (parsed.data.primaryPresenceId) {
    const primary = await scorpDb.commisPresence.findUnique({
      where: { id: parsed.data.primaryPresenceId },
      select: { id: true, matterId: true, primaryPresenceId: true, startedAt: true, location: true },
    });
    if (!primary || primary.matterId !== matterId || primary.primaryPresenceId) {
      return NextResponse.json({ error: "invalid_primary" }, { status: 400 });
    }
    const duplicate = await scorpDb.commisPresence.findFirst({
      where: {
        matterId,
        lawyerUserId,
        OR: [{ id: primary.id }, { primaryPresenceId: primary.id }],
      },
    });
    if (duplicate) {
      return NextResponse.json({ error: "lawyer_already_on_act" }, { status: 400 });
    }

    let coEndedAt: Date | null = null;
    if (parsed.data.endedAt) {
      coEndedAt = parseInstant(parsed.data.endedAt);
      if (!coEndedAt) {
        return NextResponse.json({ error: "invalid_endedAt" }, { status: 400 });
      }
    }

    const presence = await scorpDb.commisPresence.create({
      data: {
        matterId,
        primaryPresenceId: primary.id,
        lawyerUserId,
        startedAt: primary.startedAt,
        endedAt: coEndedAt,
        location: primary.location,
        unitOrAgency: null,
        agentPresent: parsed.data.agentPresent?.trim() || null,
        actComparution: false,
        pleaStatus: "PENDING",
        trialStatus: "PENDING",
        createdByUserId: user.id,
        notes: parsed.data.notes?.trim() || null,
      },
      include: { lawyerUser: { include: { profile: true } } },
    });
    revalidateCommisSurfaces(matterId);
    return NextResponse.json({ presence }, { status: 201 });
  }

  const startedAt = parseInstant(parsed.data.startedAt!);
  if (!startedAt) {
    return NextResponse.json({ error: "invalid_startedAt" }, { status: 400 });
  }
  let endedAt: Date | null = null;
  if (parsed.data.endedAt) {
    endedAt = parseInstant(parsed.data.endedAt);
    if (!endedAt) {
      return NextResponse.json({ error: "invalid_endedAt" }, { status: 400 });
    }
  }

  const presence = await scorpDb.commisPresence.create({
    data: {
      matterId,
      lawyerUserId,
      startedAt,
      endedAt,
      location: (parsed.data.location ?? COMMIS_DEFAULT_LOCATION).trim() || COMMIS_DEFAULT_LOCATION,
      unitOrAgency: null,
      agentPresent: parsed.data.agentPresent?.trim() || null,
      actComparution: parsed.data.actComparution ?? true,
      createdByUserId: user.id,
      notes: parsed.data.notes?.trim() || null,
    },
    include: {
      lawyerUser: { include: { profile: true } },
    },
  });

  revalidateCommisSurfaces(matterId);
  await syncCommisPresenceTimelineEvent({
    matterId,
    startedAt,
    location: COMMIS_DEFAULT_LOCATION,
    createdByUserId: user.id,
  });

  return NextResponse.json({ presence }, { status: 201 });
}