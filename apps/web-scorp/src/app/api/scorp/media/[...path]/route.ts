import { NextResponse } from "next/server";
import {
  isPublicAvatarMediaPath,
  readScorpMedia,
} from "@/lib/storage/scorp-storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await context.params;
  if (!segments?.length || !isPublicAvatarMediaPath(segments)) {
    return new NextResponse(null, { status: 404 });
  }
  if (segments.some((s) => s === ".." || s === "." || s.includes("\0"))) {
    return new NextResponse(null, { status: 404 });
  }

  const relativePath = segments.join("/");
  const file = await readScorpMedia(relativePath);
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
