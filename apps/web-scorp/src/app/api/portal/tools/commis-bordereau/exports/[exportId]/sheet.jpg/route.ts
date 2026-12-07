import { NextResponse } from "next/server";
import { publicCommisBordereauUrl } from "@/lib/commis/commis-bordereau-storage";

type Ctx = { params: Promise<{ exportId: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const { exportId } = await ctx.params;
  if (!/^[a-f0-9-]{36}$/i.test(exportId)) {
    return new NextResponse(null, { status: 404 });
  }

  const target = publicCommisBordereauUrl(exportId, new URL(request.url).origin);
  return NextResponse.redirect(target, 308);
}