import { NextResponse } from "next/server";
import { assertMatterAccess } from "@/lib/matter-access";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { requireMinRole } from "@/lib/session";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string; attachmentId: string }> },
) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  const { id: matterId, attachmentId } = await ctx.params;
  await assertMatterAccess(user, matterId);

  const row = await scorpDb.policeReportAttachment.findFirst({
    where: { id: attachmentId, matterId },
  });
  if (!row) return new NextResponse("Not found", { status: 404 });

  const file = await readScorpMedia(row.storageKey);
  if (!file) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Cache-Control": "private, max-age=300",
    },
  });
}
