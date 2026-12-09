import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { scorpDb } from "@khalandras/db-scorp";
import { transferPatronTitulaire } from "@/lib/org/membership-service";
import { z } from "zod";

const bodySchema = z.object({
  userId: z.string().min(1),
});

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const org = await scorpDb.employerOrganization.findUnique({ where: { id } });
  if (!org || org.status !== "ACTIVE") {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const patron = await scorpDb.user.findUnique({ where: { id: parsed.data.userId } });
  if (!patron) {
    return NextResponse.json({ error: "user_not_found" }, { status: 404 });
  }

  const result = await transferPatronTitulaire({
    organizationId: id,
    newPatronUserId: patron.id,
    actorUserId: user.id,
    reassignContractOwnership: true,
  });
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const updated = await scorpDb.employerOrganization.findUnique({ where: { id } });
  return NextResponse.json({ organization: updated, patronUserId: patron.id });
}