import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { pinMatterArticle } from "@/app/actions";
import { CodeArticleActions } from "@/components/portal/code/CodeArticleActions";
import { CodeArticleContent } from "@/components/portal/code/CodeArticleContent";
import { CodePageHeading } from "@/components/portal/code/CodePageHeading";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadeCode } from "@/content/facade";
import { buildArticleHref, buildRefSlugMap, loadLegalRefSlugMapCached } from "@/lib/legal/legal-ref-map";
import { buildFromAskQs } from "@/lib/legal/legal-article-neighbors";
import { buildCodeReturnQs } from "@/lib/legal/code-return-qs";
import { corpusCookieName, resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { workLabel } from "@/lib/legal/works";
import { requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function LegalArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    pinMatter?: string;
    from?: string;
    q?: string;
    work?: string;
    corpus?: string;
    page?: string;
    chapter?: string;
  }>;
}) {
  await requireMinRole(SiteRole.CLIENT);
  const { slug } = await params;
  const { pinMatter, from, q, work, corpus: corpusParam, page: pageParam, chapter } = await searchParams;
  const fromAsk = from === "ask";

  const cookieStore = await cookies();
  let matterCorpus: string | null = null;
  if (pinMatter) {
    const matter = await scorpDb.matter.findUnique({
      where: { id: pinMatter },
      select: { legalCorpusKey: true },
    });
    matterCorpus = matter?.legalCorpusKey ?? null;
  }
  const corpusKey = resolveCorpusKey({
    queryCorpus: corpusParam,
    cookieCorpus: cookieStore.get(corpusCookieName())?.value,
    matterCorpus,
  });

  const article = await scorpDb.legalArticle.findFirst({
    where: { slug, corpusKey },
  });
  if (!article) notFound();

  const [prev, next] = await Promise.all([
    scorpDb.legalArticle.findFirst({
      where: {
        corpusKey: article.corpusKey,
        workKey: article.workKey,
        sortOrder: { lt: article.sortOrder },
      },
      orderBy: { sortOrder: "desc" },
    }),
    scorpDb.legalArticle.findFirst({
      where: {
        corpusKey: article.corpusKey,
        workKey: article.workKey,
        sortOrder: { gt: article.sortOrder },
      },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const libraryQs = buildCodeReturnQs({
    corpus: corpusKey,
    work: work ?? article.workKey,
    q: q?.trim() || undefined,
    pinMatter,
    page: Math.max(1, Number(pageParam) || 1),
    chapter: chapter?.trim() || undefined,
  });

  const askBackParams = new URLSearchParams();
  askBackParams.set("corpus", corpusKey);
  if (q) askBackParams.set("q", q);
  askBackParams.set("work", work ?? article.workKey);
  if (pinMatter) askBackParams.set("pinMatter", pinMatter);

  const navQs = fromAsk
    ? buildFromAskQs({ q, work: work ?? article.workKey, pinMatter, corpus: corpusKey })
    : (() => {
        const p = new URLSearchParams();
        p.set("corpus", corpusKey);
        if (pinMatter) p.set("pinMatter", pinMatter);
        return p.toString();
      })();

  const displayTitle =
    article.title !== article.reference ? `${article.reference} · ${article.title}` : article.reference;

  const refRows = await loadLegalRefSlugMapCached();
  const slugByRef = buildRefSlugMap(refRows, article.workKey);

  return (
    <PortalPageFrame title={article.title} kicker={workLabel(article.workKey)}>
      <nav className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
        {fromAsk ? (
          <Link href={`/portal/code/ask?${askBackParams.toString()}`} className="scorp-link">
            {facadeCode.askReturnResults}
          </Link>
        ) : null}
        <Link href={`/portal/code?${libraryQs.toString()}`} className="scorp-link">
          Bibliothèque
        </Link>
        {article.chapterPath ? (
          <span className="text-[var(--scorp-muted)]"> · {article.chapterPath}</span>
        ) : null}
      </nav>

      <CodePageHeading title={displayTitle} subtitle={workLabel(article.workKey)} />

      <CodeArticleActions
        item={{
          slug: article.slug,
          reference: article.reference,
          title: article.title,
          workKey: article.workKey,
        }}
      />

      {pinMatter ? (
        <form action={pinMatterArticle.bind(null, pinMatter)} className="portal-card mt-6 flex flex-wrap items-end gap-3 p-4">
          <input type="hidden" name="legalArticleId" value={article.id} />
          <label className="block text-sm">
            <span className="text-[var(--scorp-muted)]">Note (optionnel)</span>
            <input name="note" className="scorp-field mt-1 w-full min-w-[12rem]" />
          </label>
          <button type="submit" className="scorp-btn-ghost px-4 py-2 text-sm">
            Épingler au dossier
          </button>
        </form>
      ) : null}

      <div className="portal-prose-surface mt-6">
        <CodeArticleContent
          body={article.body}
          slugByRef={slugByRef}
          pinMatter={pinMatter}
          corpusKey={corpusKey}
        />
      </div>

      <nav className="mt-12 flex flex-wrap justify-between gap-4 border-t border-[var(--portal-border)] pt-6 text-sm">
        {prev ? (
          <Link href={buildArticleHref(prev.slug, navQs)} className="scorp-link">
            ← {prev.reference}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={buildArticleHref(next.slug, navQs)} className="scorp-link">
            {next.reference} →
          </Link>
        ) : null}
      </nav>
    </PortalPageFrame>
  );
}