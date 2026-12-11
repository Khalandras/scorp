import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { canViewInterOrgAgreementAsync } from "@/lib/b2b/b2b-access";
import { loadB2bDeliverablePage } from "@/lib/b2b/serve-b2b-deliverable";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string; page: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id, page: pageStr } = await ctx.params;
  const page = Math.max(1, Number(pageStr) || 1);

  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id },
    include: {
      authorOrg: { select: { id: true, ownerUserId: true, createdByUserId: true, status: true } },
      counterpartyOrg: { select: { id: true, ownerUserId: true, createdByUserId: true, status: true } },
    },
  });
  if (!row) return new NextResponse("Not found", { status: 404 });
  if (!(await canViewInterOrgAgreementAsync(user, row, row.authorOrg, row.counterpartyOrg))) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const file = await loadB2bDeliverablePage(id, page);
  if (!file) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "private, max-age=60",
    },
  });
}