import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { searchArticles } from "@/lib/legal/legal-search";
import { corpusCookieName, resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { isLegalWorkKey, type LegalWorkKey } from "@/lib/legal/works";
import { checkSearchRateLimit } from "@/lib/legal/search-rate-limit";
import { cookies } from "next/headers";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || !hasMinRole(user.siteRole, SiteRole.CLIENT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!checkSearchRateLimit(user.id)) {
    return NextResponse.json({ error: "rate_limit" }, { status: 429 });
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const scope = url.searchParams.get("scope") === "work" ? "work" : "all";
  const workParam = url.searchParams.get("work");
  const workKey = workParam && isLegalWorkKey(workParam) ? (workParam as LegalWorkKey) : null;
  const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit")) || 12));
  const cookieStore = await cookies();
  const corpusKey = resolveCorpusKey({
    queryCorpus: url.searchParams.get("corpus"),
    cookieCorpus: cookieStore.get(corpusCookieName())?.value,
  });

  const t0 = Date.now();
  const { hits, resolvedReference, uniqueSlug, totalCount } = await searchArticles({
    q,
    scope,
    workKey,
    corpusKey,
    limit,
  });

  return NextResponse.json({
    hits: hits.map(({ body: _b, excerpt, ...rest }) => ({ ...rest, preview: excerpt })),
    resolvedReference,
    uniqueSlug,
    totalCount,
    tookMs: Date.now() - t0,
  });
}
