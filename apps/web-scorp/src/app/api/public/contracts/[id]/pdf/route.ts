import { NextResponse } from "next/server";
import { contractCertifiedPdfRelativePath } from "@/lib/contracts/contract-render-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({
    where: { id },
    select: { status: true, pdfUpdatedAt: true, employeeDisplayName: true },
  });
  if (!contract || contract.status !== "FINAL") {
    return new NextResponse(null, { status: 404 });
  }

  const file = await readScorpMedia(contractCertifiedPdfRelativePath(id));
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  const safeName = contract.employeeDisplayName.replace(/[^\w\s-]/g, "").trim() || "contrat";
  const etag = contract.pdfUpdatedAt?.toISOString() ?? "0";
  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="cdi-${safeName}.pdf"`,
      "Cache-Control": "public, max-age=300",
      ETag: `"${etag}"`,
    },
  });
}