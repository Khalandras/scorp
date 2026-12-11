import { NextResponse } from "next/server";
import { resolveB2bParams } from "@/lib/contracts/b2b/b2b-agreement-registry";
import { renderB2bAgreementDocument } from "@/lib/contracts/b2b/render-b2b-agreement-document";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { canViewInterOrgAgreementAsync } from "@/lib/b2b/b2b-access";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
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

  const params = resolveB2bParams(row.templateId, row.paramsJson as Record<string, unknown>);
  const html = renderB2bAgreementDocument(row.templateId, params);
  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}