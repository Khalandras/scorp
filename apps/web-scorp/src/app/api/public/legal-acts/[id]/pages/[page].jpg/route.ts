import { NextResponse } from "next/server";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { ProcedureActStatus, scorpDb } from "@khalandras/db-scorp";

type RouteCtx = { params: Promise<{ id: string; page: string }> };

export async function GET(request: Request, ctx: RouteCtx) {
  const { id, page: pageStr } = await ctx.params;
  const page = Math.max(1, Number(pageStr) || 1);
  const url = new URL(request.url);
  const rev = Number(url.searchParams.get("rev") || "0");
  if (!Number.isFinite(rev) || rev < 1) {
    return new NextResponse(null, { status: 404 });
  }

  const act = await scorpDb.procedureAct.findUnique({
    where: { id },
    select: { status: true },
  });
  if (!act || act.status !== ProcedureActStatus.FINAL) {
    return new NextResponse(null, { status: 404 });
  }

  const revision = await scorpDb.procedureActRevision.findFirst({
    where: { actId: id, revisionNumber: rev },
    select: { jpegStorageKeys: true },
  });
  const keys = Array.isArray(revision?.jpegStorageKeys)
    ? revision.jpegStorageKeys.filter((x): x is string => typeof x === "string")
    : [];
  const key = keys[page - 1];
  if (!key) return new NextResponse(null, { status: 404 });

  const file = await readScorpMedia(key);
  if (!file) return new NextResponse(null, { status: 404 });

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": 'inline; filename="acte.jpg"',
      "Cache-Control": "public, max-age=300",
    },
  });
}