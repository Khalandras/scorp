import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canManageOrgGovernance } from "@/lib/portal/org-governance-auth";
import { upsertOrganizationMember } from "@/lib/org/membership-service";
import { syncOrgPortalAccessForUser } from "@/lib/portal/sync-org-portal-access";
import { OrgRole, OrganizationMemberStatus, scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

const postSchema = z.object({
  userId: z.string().min(1),
  orgRole: z.nativeEnum(OrgRole),
  status: z.nativeEnum(OrganizationMemberStatus).optional(),
});

const patchSchema = z.object({
  userId: z.string().min(1),
  orgRole: z.nativeEnum(OrgRole).optional(),
  status: z.nativeEnum(OrganizationMemberStatus).optional(),
});

export async function GET(_request: Request, ctx: Ctx) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id: organizationId } = await ctx.params;
  if (!(await canManageOrgGovernance(user, organizationId))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const members = await scorpDb.organizationMember.findMany({
    where: { organizationId },
    orderBy: { createdAt: "asc" },
    include: {
      user: {
        select: {
          id: true,
          loginUsername: true,
          discordUsername: true,
          profile: { select: { displayName: true } },
        },
      },
    },
  });

  const org = await scorpDb.employerOrganization.findUnique({
    where: { id: organizationId },
    select: { ownerUserId: true },
  });

  return NextResponse.json({ members, ownerUserId: org?.ownerUserId ?? null });
}

export async function POST(request: Request, ctx: Ctx) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id: organizationId } = await ctx.params;
  if (!(await canManageOrgGovernance(user, organizationId))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = postSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { userId, orgRole } = parsed.data;
  const status = parsed.data.status ?? OrganizationMemberStatus.ACTIVE;

  const result = await upsertOrganizationMember({
    organizationId,
    userId,
    orgRole,
    status,
    actorUserId: user.id,
    transferPatron: orgRole === OrgRole.CEO && status === OrganizationMemberStatus.ACTIVE,
    reassignContractOwnership: false,
  });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  if (status === OrganizationMemberStatus.ACTIVE) {
    await syncOrgPortalAccessForUser(userId, { orgRole, becameActive: true });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id: organizationId } = await ctx.params;
  if (!(await canManageOrgGovernance(user, organizationId))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const existing = await scorpDb.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: parsed.data.userId },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const orgRole = parsed.data.orgRole ?? existing.orgRole;
  const status = parsed.data.status ?? existing.status;

  const result = await upsertOrganizationMember({
    organizationId,
    userId: parsed.data.userId,
    orgRole,
    status,
    actorUserId: user.id,
    transferPatron: orgRole === OrgRole.CEO && status === OrganizationMemberStatus.ACTIVE,
    reassignContractOwnership: false,
  });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  if (status === OrganizationMemberStatus.ACTIVE) {
    await syncOrgPortalAccessForUser(parsed.data.userId, { orgRole, becameActive: true });
  }

  return NextResponse.json({ ok: true });
}