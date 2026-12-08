import { NextResponse } from "next/server";
import { resolveRequestCorpusKey } from "@/lib/legal/resolve-request-corpus";
import { getInfractionById } from "@/lib/legal/seven-sentence/load-corpus";
import { auth } from "@/auth";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || !hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const corpusKey = await resolveRequestCorpusKey(request);
  const inf = getInfractionById(id, corpusKey);
  if (!inf) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ infraction: inf });
}