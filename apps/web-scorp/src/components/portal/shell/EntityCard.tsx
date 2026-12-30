import type { ReactNode } from "react";
import Link from "next/link";

export function EntityCard({
  variant = "grid",
  href,
  title,
  meta,
  badges,
  footer,
  className = "",
}: {
  variant?: "grid" | "list";
  href?: string;
  title: ReactNode;
  meta?: ReactNode;
  badges?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const titleNode = href ? (
    <Link href={href} className="scorp-focus-ring font-medium text-white hover:text-[var(--scorp-gold)]">
      {title}
    </Link>
  ) : (
    <span className="font-medium text-white">{title}</span>
  );

  if (variant === "list") {
    return (
      <article
        className={`portal-card portal-card--holo flex flex-wrap items-center gap-fib-2 p-fib-2 text-fib-sm ${className}`}
      >
        <div className="min-w-0 flex-1">
          {titleNode}
          {meta ? <div className="mt-0.5 text-xs text-[var(--scorp-muted)]">{meta}</div> : null}
        </div>
        {badges ? <div className="flex flex-wrap gap-2 text-xs">{badges}</div> : null}
        {footer ? <div className="text-xs text-[var(--scorp-muted)]">{footer}</div> : null}
      </article>
    );
  }

  return (
    <article
      className={`portal-card portal-card--holo scorp-card-lift flex h-full flex-col p-fib-3 ${className}`}
    >
      {titleNode}
      {meta ? <div className="mt-1 text-sm text-[var(--scorp-muted)]">{meta}</div> : null}
      {badges ? <div className="mt-2 flex flex-wrap gap-2 text-xs">{badges}</div> : null}
      {footer ? <div className="mt-auto pt-2 text-xs text-[var(--scorp-muted)]">{footer}</div> : null}
    </article>
  );
}