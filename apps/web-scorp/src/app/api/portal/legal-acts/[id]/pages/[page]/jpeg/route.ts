import { NextResponse } from "next/server";
import { getLegalActApiUser } from "@/lib/legal-acts/legal-act-api-auth";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import { currentJpegKeysForAct } from "@/lib/legal-acts/publish-procedure-act";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(request: Request, ctx: { params: Promise<{ id: string; page: string }> }) {
  const authResult = await getLegalActApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id, page: pageStr } = await ctx.params;
  const page = Math.max(1, Number(pageStr) || 1);

  const act = await scorpDb.procedureAct.findUnique({ where: { id } });
  if (!act) return new NextResponse("Not found", { status: 404 });
  if (!(await canAccessProcedureAct(user, act))) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const url = new URL(request.url);
  const revParam = url.searchParams.get("rev");
  let keys = currentJpegKeysForAct(act);

  if (revParam) {
    const rev = await scorpDb.procedureActRevision.findFirst({
      where: { actId: id, revisionNumber: Number(revParam) },
    });
    if (rev) keys = (rev.jpegStorageKeys as string[]) ?? keys;
  }

  const key = keys[page - 1];
  if (!key) return new NextResponse("Not found", { status: 404 });

  const file = await readScorpMedia(key);
  if (!file) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=3600",
    },
  });
}