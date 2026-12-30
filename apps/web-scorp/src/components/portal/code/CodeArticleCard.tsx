import Link from "next/link";
import { LEGAL_WORKS } from "@/lib/legal/works";

type Props = {
  href: string;
  reference: string;
  title: string;
  workKey: string;
  excerptHtml?: string;
  showWorkBadge?: boolean;
};

function workShort(workKey: string): string {
  return LEGAL_WORKS.find((w) => w.key === workKey)?.short ?? workKey.replace(/^seven-/, "").slice(0, 12);
}

export function CodeArticleCard({
  href,
  reference,
  title,
  workKey,
  excerptHtml,
  showWorkBadge = false,
}: Props) {
  return (
    <Link
      href={href}
      className="portal-code-article-card scorp-focus-ring portal-card scorp-card-lift block min-w-0 p-4 sm:p-5 text-sm"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="font-mono text-[var(--scorp-gold)]">{reference}</span>
        {showWorkBadge ? (
          <span className="rounded border border-[var(--portal-border)] px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--scorp-muted)]">
            {workShort(workKey)}
          </span>
        ) : null}
      </div>
      <p className="mt-1.5 line-clamp-2 break-words text-[var(--scorp-text)]">{title}</p>
      {excerptHtml ? (
        <p
          className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--scorp-muted)]"
          dangerouslySetInnerHTML={{ __html: excerptHtml }}
        />
      ) : null}
    </Link>
  );
}