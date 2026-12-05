import { NextResponse } from "next/server";
import { PortalInviteStatus, scorpDb } from "@khalandras/db-scorp";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const invite = await scorpDb.portalInvite.findUnique({ where: { id } });
  if (!invite) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (invite.status === PortalInviteStatus.CONSUMED) {
    return NextResponse.json({ error: "already_consumed" }, { status: 400 });
  }

  await scorpDb.portalInvite.update({
    where: { id },
    data: {
      status: PortalInviteStatus.REVOKED,
      revokedAt: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}