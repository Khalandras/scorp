import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { corpusCookieName, resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { cookies } from "next/headers";
import { legalArticleMatchesCorpus } from "@/lib/legal/legal-code-pin-corpus";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || !hasMinRole(user.siteRole, SiteRole.CLIENT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const url = new URL(request.url);
  const cookieStore = await cookies();
  const corpusKey = resolveCorpusKey({
    queryCorpus: url.searchParams.get("corpus"),
    cookieCorpus: cookieStore.get(corpusCookieName())?.value,
  });

  const pins = await scorpDb.userLegalArticlePin.findMany({
    where: { userId: user.id, corpusKey },
    include: {
      legalArticle: {
        select: { id: true, slug: true, reference: true, title: true },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({
    pins: pins.map((p) => ({
      legalArticleId: p.legalArticleId,
      slug: p.legalArticle.slug,
      reference: p.legalArticle.reference,
      title: p.legalArticle.title,
    })),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || !hasMinRole(user.siteRole, SiteRole.CLIENT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  let body: { legalArticleId?: string; corpusKey?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  if (!body.legalArticleId) return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  const cookieStore = await cookies();
  const corpusKey =
    body.corpusKey?.trim() ||
    resolveCorpusKey({ cookieCorpus: cookieStore.get(corpusCookieName())?.value });

  const article = await scorpDb.legalArticle.findUnique({
    where: { id: body.legalArticleId },
    select: { id: true, corpusKey: true },
  });
  if (!article) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!legalArticleMatchesCorpus(article.corpusKey, corpusKey)) {
    return NextResponse.json({ error: "corpus_mismatch" }, { status: 400 });
  }

  const count = await scorpDb.userLegalArticlePin.count({ where: { userId: user.id } });
  await scorpDb.userLegalArticlePin.upsert({
    where: {
      userId_legalArticleId: { userId: user.id, legalArticleId: body.legalArticleId },
    },
    create: {
      userId: user.id,
      legalArticleId: body.legalArticleId,
      corpusKey: article.corpusKey,
      sortOrder: count,
    },
    update: { corpusKey: article.corpusKey },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const legalArticleId = url.searchParams.get("legalArticleId")?.trim();
  if (!legalArticleId) return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  await scorpDb.userLegalArticlePin.deleteMany({
    where: { userId: session.user.id, legalArticleId },
  });
  return NextResponse.json({ ok: true });
}