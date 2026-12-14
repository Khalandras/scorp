import { NextResponse } from "next/server";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ exportId: string }> };

export async function GET(_request: Request, ctx: RouteCtx) {
  const { exportId } = await ctx.params;
  if (!exportId || exportId.length > 80) {
    return new NextResponse(null, { status: 404 });
  }

  const row = await scorpDb.matterExport.findUnique({
    where: { id: exportId },
    select: { storageKey: true, createdAt: true },
  });
  if (!row?.storageKey) return new NextResponse(null, { status: 404 });

  const file = await readScorpMedia(row.storageKey);
  if (!file) return new NextResponse(null, { status: 404 });

  const etag = row.createdAt.toISOString();
  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": 'inline; filename="export.jpg"',
      "Cache-Control": "public, max-age=300",
      ETag: `"${etag}"`,
    },
  });
}