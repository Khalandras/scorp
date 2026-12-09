import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canManageOrgGovernance } from "@/lib/portal/org-governance-auth";
import { transferPatronTitulaire } from "@/lib/org/membership-service";
import { scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

const bodySchema = z.object({
  userId: z.string().min(1),
  reassignContractOwnership: z.boolean().optional(),
});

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

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const result = await transferPatronTitulaire({
    organizationId,
    newPatronUserId: parsed.data.userId,
    actorUserId: user.id,
    reassignContractOwnership: parsed.data.reassignContractOwnership ?? true,
  });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}