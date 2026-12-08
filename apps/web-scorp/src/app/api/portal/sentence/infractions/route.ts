import { NextResponse } from "next/server";
import { resolveRequestCorpusKey } from "@/lib/legal/resolve-request-corpus";
import { searchInfractions } from "@/lib/legal/seven-sentence/search";
import { loadSentenceCorpus } from "@/lib/legal/seven-sentence/load-corpus";
import { auth } from "@/auth";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || !hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit")) || 12));
  const corpusKey = await resolveRequestCorpusKey(request);
  const hits = searchInfractions(q, limit, corpusKey);
  const { version } = loadSentenceCorpus(corpusKey);
  return NextResponse.json({
    hits: hits.map((h) => ({
      id: h.id,
      article: h.article,
      label: h.label,
      category: h.category,
      fineBase: h.fineBase,
      custodyMinutesBase: h.custodyMinutesBase,
    })),
    corpusVersion: version,
  });
}