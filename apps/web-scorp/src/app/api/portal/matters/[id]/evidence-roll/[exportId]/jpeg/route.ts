import { NextResponse } from "next/server";
import { readMatterExportJpeg } from "@/lib/matters/serve-matter-export-jpeg";
import { assertMatterAccess } from "@/lib/matter-access";
import { requireUser } from "@/lib/session";
import { MatterExportKind } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string; exportId: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { user } = await requireUser();
  const { id, exportId } = await ctx.params;
  await assertMatterAccess(user, id);
  const media = await readMatterExportJpeg(id, exportId, MatterExportKind.EVIDENCE_ROLL);
  if (!media) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return new NextResponse(new Uint8Array(media.data), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" },
  });
}