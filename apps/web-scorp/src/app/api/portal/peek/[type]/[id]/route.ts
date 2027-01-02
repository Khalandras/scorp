import { NextResponse } from "next/server";
import { assertMatterAccess } from "@/lib/matter-access";
import { requireUser, hasMinRole } from "@/lib/session";
import { MatterStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ type: string; id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  const { type, id } = await ctx.params;

  if (type === "matter") {
    await assertMatterAccess(user, id);
    const matter = await scorpDb.matter.findUnique({
      where: { id },
      select: {
        id: true,
        number: true,
        title: true,
        status: true,
        nextDeadlineAt: true,
        clientRecord: { select: { displayName: true } },
        events: { orderBy: { occurredAt: "desc" }, take: 3, select: { label: true, occurredAt: true } },
      },
    });
    if (!matter) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({
      type: "matter",
      id: matter.id,
      label: `${matter.number} · ${matter.title}`,
      status: matter.status,
      clientName: matter.clientRecord?.displayName ?? null,
      nextDeadlineAt:
        matter.status === MatterStatus.CLOSED
          ? null
          : (matter.nextDeadlineAt?.toISOString() ?? null),
      events: matter.events,
    });
  }

  if (type === "client" && hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    const client = await scorpDb.clientRecord.findUnique({
      where: { id },
      select: { id: true, displayName: true },
    });
    if (!client) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({
      type: "client",
      id: client.id,
      label: client.displayName,
    });
  }

  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}