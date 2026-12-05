import { NextResponse } from "next/server";
import {
  sentenceEvaluationSheetRelativePath,
  sentenceSheetRelativePath,
} from "@/lib/legal/seven-sentence/sentence-sheet-storage";
import { readScorpMedia } from "@/lib/storage/scorp-storage";

type Ctx = { params: Promise<{ exportId: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { exportId } = await ctx.params;
  if (!/^[a-zA-Z0-9-]+$/.test(exportId)) {
    return new NextResponse(null, { status: 404 });
  }
  let file = await readScorpMedia(sentenceEvaluationSheetRelativePath(exportId));
  if (!file) {
    file = await readScorpMedia(sentenceSheetRelativePath(exportId));
  }
  if (!file) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "public, max-age=300",
    },
  });
}