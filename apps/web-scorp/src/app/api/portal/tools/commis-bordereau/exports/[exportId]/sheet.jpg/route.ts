import { NextResponse } from "next/server";
import { getCommisBordereauApiUser } from "@/lib/commis/commis-api-auth";
import { commisBordereauRelativePath } from "@/lib/commis/commis-bordereau-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";

type Ctx = { params: Promise<{ exportId: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const authResult = await getCommisBordereauApiUser();
  if ("error" in authResult) return authResult.error;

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
      "Cache-Control": "private, max-age=300",
    },
  });
}