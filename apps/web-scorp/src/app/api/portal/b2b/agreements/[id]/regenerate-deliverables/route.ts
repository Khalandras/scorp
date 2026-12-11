import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { canEditInterOrgDraftAsync, canViewInterOrgAgreementAsync } from "@/lib/b2b/b2b-access";
import { isContractsStaff } from "@/lib/contracts/access";
import { regenerateB2bDeliverables } from "@/lib/b2b/regenerate-b2b-deliverables";
import { scorpDb } from "@khalandras/db-scorp";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id },
    include: {
      authorOrg: { select: { id: true, ownerUserId: true, createdByUserId: true, status: true } },
      counterpartyOrg: { select: { id: true, ownerUserId: true, createdByUserId: true, status: true } },
    },
  });
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canViewInterOrgAgreementAsync(user, row, row.authorOrg, row.counterpartyOrg))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!isContractsStaff(user) && !(await canEditInterOrgDraftAsync(user, row.authorOrg))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const result = await regenerateB2bDeliverables(row);
  if (!result.ok) {
    return NextResponse.json({ error: result.errorCode ?? "raster_failed", ...result }, { status: 400 });
  }
  return NextResponse.json(result);
}