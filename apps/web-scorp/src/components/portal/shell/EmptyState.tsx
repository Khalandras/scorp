import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="portal-card mt-fib-2 p-fib-4 text-center text-fib-sm">
      <p className="font-medium text-white">{title}</p>
      {description ? <p className="mt-fib-1 text-[var(--scorp-muted)]">{description}</p> : null}
      {action ? <div className="mt-fib-2 flex justify-center">{action}</div> : null}
    </div>
  );
}