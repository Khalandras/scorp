import { NextResponse } from "next/server";
import {
  isB2bPublicDeliverableStatus,
  loadB2bDeliverablePage,
} from "@/lib/b2b/serve-b2b-deliverable";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string; page: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id, page } = await ctx.params;
  const pageNum = Number(String(page).replace(/\.jpg$/i, ""));
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    return new NextResponse(null, { status: 404 });
  }

  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id },
    select: { status: true, sheetUpdatedAt: true },
  });
  if (!row || !isB2bPublicDeliverableStatus(row.status)) {
    return new NextResponse(null, { status: 404 });
  }

  const file = await loadB2bDeliverablePage(id, pageNum);
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  const etag = row.sheetUpdatedAt?.toISOString() ?? "0";
  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "public, max-age=300",
      ETag: `"${etag}-p${pageNum}"`,
    },
  });
}