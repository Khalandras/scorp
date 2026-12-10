import { NextResponse } from "next/server";
import { diffAgreementPayloadSnapshots } from "@/lib/b2b/agreement-revision-diff";
import { requireUser } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

/** Compare le corps convention vs modules / articles personnalisés (pas de table révision B2B). */
export async function GET(_request: Request, ctx: Ctx) {
  await requireUser();
  const { id } = await ctx.params;
  const agreement = await scorpDb.interOrgAgreement.findUnique({ where: { id } });
  if (!agreement) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const lines = diffAgreementPayloadSnapshots(
    agreement.paramsJson as Record<string, unknown>,
    {
      selectedOfferings: agreement.selectedOfferingsJson,
      customArticles: agreement.customArticlesJson,
    } as Record<string, unknown>,
  );

  return NextResponse.json({ lines });
}