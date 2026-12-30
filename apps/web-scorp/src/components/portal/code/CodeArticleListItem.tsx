import Link from "next/link";
import { CodeArticleActions } from "@/components/portal/code/CodeArticleActions";
import { CodeArticlePinAction } from "@/components/portal/code/CodeArticlePinAction";
import {
  browseBodyExcerpt,
  inferArticleTags,
  type ArticleDisplayTag,
} from "@/lib/legal/code-editorial";

export type CodeListArticle = {
  id: string;
  slug: string;
  reference: string;
  title: string;
  workKey: string;
  body: string;
};

function TagPill({ tag }: { tag: ArticleDisplayTag }) {
  return (
    <span className={`portal-code-tag portal-code-tag--${tag.variant}`}>{tag.label}</span>
  );
}

export function CodeArticleListItem({
  article,
  href,
  pinMatter,
  excerptHtml,
}: {
  article: CodeListArticle;
  href: string;
  pinMatter?: string;
  excerptHtml?: string;
}) {
  const tags = inferArticleTags(article.title, article.body, article.workKey, article.reference);
  const excerpt = excerptHtml ?? browseBodyExcerpt(article.body);
  const qualItem = {
    slug: article.slug,
    reference: article.reference,
    title: article.title,
    workKey: article.workKey,
  };

  return (
    <article className="portal-code-list-item portal-card scorp-card-lift min-w-0 p-4 sm:p-5">
      <Link href={href} className="scorp-focus-ring font-display text-base text-[var(--scorp-gold)] hover:underline sm:text-lg">
        {article.reference} — {article.title}
      </Link>
      <div className="mt-2 flex min-w-0 flex-wrap gap-1.5">
        {tags.map((tag) => (
          <TagPill key={tag.label} tag={tag} />
        ))}
      </div>
      {excerpt ? (
        excerptHtml ? (
          <p
            className="portal-code-list-item__excerpt mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--scorp-muted)]"
            dangerouslySetInnerHTML={{ __html: excerptHtml }}
          />
        ) : (
          <p className="portal-code-list-item__excerpt mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--scorp-muted)]">
            {excerpt}
          </p>
        )
      ) : null}
      <div className="portal-code-list-item__actions mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--portal-border)] pt-3">
        <CodeArticleActions item={qualItem} />
        {pinMatter ? (
          <CodeArticlePinAction matterId={pinMatter} legalArticleId={article.id} />
        ) : null}
      </div>
    </article>
  );
}