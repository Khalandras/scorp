import Link from "next/link";
import { resolveSuggestedReference } from "@/lib/legal/legal-search";
import { workLabel } from "@/lib/legal/works";

export async function SuggestedReferenceLinks({ labels }: { labels: string[] }) {
  const groups = await Promise.all(
    labels.map(async (label) => ({
      label,
      articles: await resolveSuggestedReference(label),
    })),
  );

  return (
    <p className="text-sm">
      Articles suggérés :{" "}
      {groups.map((g, gi) => (
        <span key={g.label}>
          {gi > 0 ? " · " : ""}
          <span className="text-[var(--scorp-muted)]">{g.label}</span>
          {g.articles.length === 0 ? (
            <span className="text-[var(--scorp-muted)]"> (non résolu)</span>
          ) : (
            g.articles.map((a, ai) => (
              <span key={a.slug}>
                {ai > 0 ? ", " : " → "}
                <Link href={`/portal/code/article/${a.slug}`} className="scorp-link">
                  {a.reference}
                </Link>
                <span className="text-xs text-[var(--scorp-muted)]"> ({workLabel(a.workKey)})</span>
              </span>
            ))
          )}
        </span>
      ))}
    </p>
  );
}
