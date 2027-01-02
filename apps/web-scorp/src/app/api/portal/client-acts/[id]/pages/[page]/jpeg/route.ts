import { NextResponse } from "next/server";
import { findOwnClientAct, getClientActApiUser } from "@/lib/legal-acts/client-act-service";
import { clientActState } from "@/lib/legal-acts/client-act-state";
import { parseJpegStorageKeys } from "@/lib/legal-acts/legal-act-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string; page: string }> }) {
  const authResult = await getClientActApiUser();
  if ("error" in authResult) return authResult.error;
  const { id, page } = await ctx.params;
  const act = await findOwnClientAct(authResult.userId, id);
  if (!act || clientActState(act) !== "published") return new NextResponse("Not found", { status: 404 });

  const key = parseJpegStorageKeys(act.jpegStorageKeys)[Math.max(1, Number(page) || 1) - 1];
  const file = key ? await readScorpMedia(key) : null;
  if (!file) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(file.data), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" },
  });
}
