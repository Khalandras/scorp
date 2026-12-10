import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  await requireUser();
  const { id } = await ctx.params;
  const installment = await scorpDb.engagementInstallment.findUnique({
    where: { id },
    include: { receipt: true },
  });
  if (!installment?.receipt) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const media = await readScorpMedia(installment.receipt.storageKey);
  if (!media) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return new NextResponse(new Uint8Array(media.data), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=300" },
  });
}