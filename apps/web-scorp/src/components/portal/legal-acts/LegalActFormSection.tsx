import type { ReactNode } from "react";

export function LegalActFormSection({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <fieldset className="space-y-3 rounded-md border border-[var(--scorp-border)] bg-black/20 p-4">
      <legend className="flex w-full items-baseline justify-between gap-2 px-1">
        <span className="text-sm font-semibold uppercase tracking-wide text-white">{title}</span>
        {count != null ? (
          <span className="shrink-0 text-[11px] font-normal normal-case text-[var(--scorp-gold)]">
            {count} {count === 1 ? "élément" : "éléments"}
          </span>
        ) : null}
      </legend>
      {children}
    </fieldset>
  );
}