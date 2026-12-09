import { NextResponse } from "next/server";
import { scorpDb } from "@khalandras/db-scorp";
import { readScorpMedia, scorpMediaRelativeFromStorageKey } from "@/lib/storage/scorp-storage";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!id || id.length > 40 || !/^[a-z0-9]+$/i.test(id)) {
    return new NextResponse(null, { status: 404 });
  }

  const asset = await scorpDb.hostedAsset.findUnique({
    where: { id },
    select: { storageKey: true, mimeType: true },
  });
  if (!asset?.storageKey || asset.storageKey === "pending") {
    return new NextResponse(null, { status: 404 });
  }

  const relative = scorpMediaRelativeFromStorageKey(asset.storageKey);
  const file = await readScorpMedia(relative);
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  const mime = asset.mimeType || file.mimeType;
  const headers: Record<string, string> = {
    "Content-Type": mime,
    "Cache-Control": "public, max-age=86400",
  };
  if (mime === "image/jpeg" || mime === "image/jpg") {
    headers["Content-Disposition"] = 'inline; filename="bordereau.jpg"';
  }

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers,
  });
}