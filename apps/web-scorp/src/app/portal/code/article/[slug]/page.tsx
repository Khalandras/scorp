import Link from "next/link";
import { notFound } from "next/navigation";
import { pinMatterArticle } from "@/app/actions";
import { ArticleBodyWithCrossLinks } from "@/components/portal/ArticleCrossLinks";
import { ScrollReveal } from "@/components/public/ScrollReveal";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadeCode } from "@/content/facade";
import { buildArticleHref } from "@/lib/legal/legal-ref-map";
import { buildFromAskQs } from "@/lib/legal/legal-article-neighbors";
import { workLabel } from "@/lib/legal/works";
import { requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function LegalArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ pinMatter?: string; from?: string; q?: string; work?: string }>;
}) {
  await requireMinRole(SiteRole.CLIENT);
  const { slug } = await params;
  const { pinMatter, from, q, work } = await searchParams;
  const fromAsk = from === "ask";

  const article = await scorpDb.legalArticle.findUnique({ where: { slug } });
  if (!article) notFound();

  const [prev, next] = await Promise.all([
    scorpDb.legalArticle.findFirst({
      where: { workKey: article.workKey, sortOrder: { lt: article.sortOrder } },
      orderBy: { sortOrder: "desc" },
    }),
    scorpDb.legalArticle.findFirst({
      where: { workKey: article.workKey, sortOrder: { gt: article.sortOrder } },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const libraryQs = new URLSearchParams({ work: article.workKey });
  if (pinMatter) libraryQs.set("pinMatter", pinMatter);

  const askBackParams = new URLSearchParams();
  if (q) askBackParams.set("q", q);
  askBackParams.set("work", work ?? article.workKey);
  if (pinMatter) askBackParams.set("pinMatter", pinMatter);

  const navQs = fromAsk
    ? buildFromAskQs({ q, work: work ?? article.workKey, pinMatter })
    : pinMatter
      ? `pinMatter=${encodeURIComponent(pinMatter)}`
      : "";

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

      <h1 className="font-display mt-4 text-2xl text-[var(--scorp-gold)]">
        {article.reference}
        {article.title !== article.reference ? (
          <span className="mt-2 block text-xl text-white">{article.title}</span>
        ) : null}
      </h1>

      <p className="mt-2 font-mono text-xs text-[var(--scorp-muted)] select-all">{article.reference}</p>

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
        <ScrollReveal>
          <ArticleBodyWithCrossLinks body={article.body} workKey={article.workKey} pinMatter={pinMatter} />
        </ScrollReveal>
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
