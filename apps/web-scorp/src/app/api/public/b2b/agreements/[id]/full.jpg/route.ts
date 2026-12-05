import { NextResponse } from "next/server";
import {
  isB2bPublicDeliverableStatus,
  loadB2bDeliverableStacked,
} from "@/lib/b2b/serve-b2b-deliverable";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id },
    select: { status: true, sheetUpdatedAt: true },
  });
  if (!row || !isB2bPublicDeliverableStatus(row.status)) {
    return new NextResponse(null, { status: 404 });
  }

  const file = await loadB2bDeliverableStacked(id);
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  const etag = row.sheetUpdatedAt?.toISOString() ?? "0";
  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "public, max-age=300",
      ETag: `"${etag}-full-stacked"`,
    },
  });
}