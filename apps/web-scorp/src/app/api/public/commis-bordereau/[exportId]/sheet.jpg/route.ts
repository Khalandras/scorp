import { NextResponse } from "next/server";
import { commisBordereauRelativePath } from "@/lib/commis/commis-bordereau-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";

type Ctx = { params: Promise<{ exportId: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { exportId } = await ctx.params;
  if (!/^[a-f0-9-]{36}$/i.test(exportId)) {
    return new NextResponse(null, { status: 404 });
  }

  const file = await readScorpMedia(commisBordereauRelativePath(exportId));
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "public, max-age=86400",
      "Content-Disposition": 'inline; filename="bordereau.jpg"',
    },
  });
}