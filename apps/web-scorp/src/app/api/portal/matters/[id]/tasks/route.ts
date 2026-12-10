import { NextResponse } from "next/server";
import { appendMatterAudit } from "@/lib/matters/matter-audit";
import { assertMatterAccess } from "@/lib/matter-access";
import { hasMinRole, requireUser } from "@/lib/session";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const tasks = await scorpDb.matterTask.findMany({
    where: { matterId: id },
    orderBy: [{ completedAt: "asc" }, { dueAt: "asc" }],
  });
  return NextResponse.json({ tasks });
}

const postSchema = z.object({
  title: z.string().min(1).max(300),
  assignedToUserId: z.string().optional(),
  dueAt: z.string().datetime().optional(),
});

const patchSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(300).optional(),
  assignedToUserId: z.string().nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  completedAt: z.string().datetime().nullable().optional(),
});

export async function POST(request: Request, ctx: Ctx) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  await assertMatterAccess(user, id);
  const parsed = postSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const task = await scorpDb.matterTask.create({
    data: {
      matterId: id,
      title: parsed.data.title,
      assignedToUserId: parsed.data.assignedToUserId,
      dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
      createdByUserId: user.id,
    },
  });
  await appendMatterAudit(id, user.id, "task.create", { taskId: task.id });
  return NextResponse.json({ task });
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
  const task = await scorpDb.matterTask.updateMany({
    where: { id: parsed.data.id, matterId: id },
    data: {
      title: parsed.data.title,
      assignedToUserId: parsed.data.assignedToUserId,
      dueAt: parsed.data.dueAt === undefined ? undefined : parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
      completedAt:
        parsed.data.completedAt === undefined
          ? undefined
          : parsed.data.completedAt
            ? new Date(parsed.data.completedAt)
            : null,
    },
  });
  if (task.count === 0) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await appendMatterAudit(id, user.id, "task.update", { taskId: parsed.data.id });
  return NextResponse.json({ ok: true });
}