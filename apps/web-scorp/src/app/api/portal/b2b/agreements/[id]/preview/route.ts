import { NextResponse } from "next/server";
import { resolveB2bParams } from "@/lib/contracts/b2b/b2b-agreement-registry";
import { renderB2bAgreementDocument } from "@/lib/contracts/b2b/render-b2b-agreement-document";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { canViewInterOrgAgreementAsync } from "@/lib/b2b/b2b-access";
import { enrichB2bAgreementParams } from "@/lib/b2b/b2b-enrich-params";
import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";
import { scorpDb } from "@khalandras/db-scorp";

const orgSelect = {
  id: true,
  legalName: true,
  displayName: true,
  representativeName: true,
  defaultSectorId: true,
  ownerUserId: true,
  createdByUserId: true,
  status: true,
} as const;

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;

  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id },
    include: {
      authorOrg: { select: orgSelect },
      counterpartyOrg: { select: orgSelect },
    },
  });
  if (!row) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await canViewInterOrgAgreementAsync(user, row, row.authorOrg, row.counterpartyOrg))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const selected = (row.selectedOfferingsJson as SelectedOfferingLine[]) ?? [];
  const articles = (row.customArticlesJson as B2bCustomArticle[]) ?? [];
  const baseParams = (row.paramsJson as Record<string, unknown>) ?? {};
  const enriched = enrichB2bAgreementParams(
    row.sectorId,
    row.authorOrg,
    row.counterpartyOrg,
    selected,
    articles,
    baseParams,
    {
      activationMode: row.activationMode,
      cabinetVisaPolicy: row.cabinetVisaPolicy,
      coPresentNote: row.coPresentNote,
      activatedAt: row.activatedAt,
    },
  );
  const params = resolveB2bParams(row.templateId, enriched);
  const html = renderB2bAgreementDocument(row.templateId, params);
  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}