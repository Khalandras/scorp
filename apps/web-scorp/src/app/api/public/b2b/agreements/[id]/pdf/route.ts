import { NextResponse } from "next/server";
import { isB2bPublicDeliverableStatus, loadB2bDeliverablePdf } from "@/lib/b2b/serve-b2b-deliverable";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id },
    select: { status: true, pdfUpdatedAt: true, title: true },
  });
  if (!row || !isB2bPublicDeliverableStatus(row.status)) {
    return new NextResponse(null, { status: 404 });
  }

  const file = await loadB2bDeliverablePdf(id);
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  const safeName = row.title.replace(/[^\w\s-]/g, "").trim() || "convention";
  const etag = row.pdfUpdatedAt?.toISOString() ?? "0";
  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="convention-${safeName}.pdf"`,
      "Cache-Control": "public, max-age=300",
      ETag: `"${etag}"`,
    },
  });
}