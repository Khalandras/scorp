import { NextResponse } from "next/server";
import {
  contractFullStackedRelativePath,
  contractPageRelativePath,
} from "@/lib/contracts/contract-render-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({
    where: { id },
    select: { status: true, sheetUpdatedAt: true },
  });
  if (!contract || contract.status !== "FINAL") {
    return new NextResponse(null, { status: 404 });
  }

  let file = await readScorpMedia(contractFullStackedRelativePath(id));
  if (!file) {
    file = await readScorpMedia(contractPageRelativePath(id, 1, "full"));
  }
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  const etag = contract.sheetUpdatedAt?.toISOString() ?? "0";
  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "public, max-age=300",
      ETag: `"${etag}-full-stacked"`,
    },
  });
}