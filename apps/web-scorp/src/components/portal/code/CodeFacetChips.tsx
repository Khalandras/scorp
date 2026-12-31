import Link from "next/link";
import { CODE_SEARCH_FACETS } from "@/lib/legal/code-facets";

export function CodeFacetChips({
  work,
  pinMatter,
  corpusKey,
  currentQ,
  className = "",
}: {
  work: string;
  pinMatter?: string;
  corpusKey?: string;
  currentQ?: string;
  className?: string;
}) {
  return (
    <div className={`portal-code-facets portal-code-facets-scroll min-w-0 ${className}`.trim()}>
      <div className="portal-code-facets-inner">
        {CODE_SEARCH_FACETS.map((f) => {
          const p = new URLSearchParams();
          p.set("work", work);
          p.set("q", f.q);
          if (corpusKey) p.set("corpus", corpusKey);
          if (pinMatter) p.set("pinMatter", pinMatter);
          const active = currentQ?.toLowerCase() === f.q.toLowerCase();
          return (
            <Link
              key={f.id}
              href={`/portal/code?${p.toString()}`}
              className={`portal-code-facet-chip scorp-focus-ring rounded-full border px-3 py-1 text-xs whitespace-nowrap ${
                active
                  ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
                  : "border-[var(--portal-border)] text-[var(--scorp-muted)] hover:border-[var(--scorp-gold)] hover:text-[var(--scorp-text)]"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}