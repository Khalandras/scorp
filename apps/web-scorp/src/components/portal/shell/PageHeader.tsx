import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-fib-2 flex flex-wrap items-end justify-between gap-fib-2">
      <div className="min-w-0">
        <h2 className="font-display text-lg text-white">{title}</h2>
        {description ? <p className="mt-1 text-sm text-[var(--scorp-muted)]">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}