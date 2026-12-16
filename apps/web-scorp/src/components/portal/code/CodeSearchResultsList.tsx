"use client";

import { useState } from "react";
import { facadeCode } from "@/content/facade";
import { CodeSearchResultCard, type CodeResultHit } from "@/components/portal/code/CodeSearchResultCard";

export function CodeSearchResultsList({
  hits,
  highlightTerms,
  corpusKey,
  pinMatter,
  articleReturnQs,
  libraryQs,
  neighborsBySlug,
  pinnedIds,
  onTogglePin,
}: {
  hits: CodeResultHit[];
  highlightTerms: string[];
  corpusKey: string;
  pinMatter?: string;
  articleReturnQs: string;
  libraryQs: string;
  neighborsBySlug: Record<string, { prev?: { slug: string; reference: string }; next?: { slug: string; reference: string } }>;
  pinnedIds: Set<string>;
  onTogglePin: (legalArticleId: string) => void;
}) {
  const [expandAll, setExpandAll] = useState(false);

  return (
    <div className="mt-6 space-y-4">
      {hits.length > 1 ? (
        <div className="flex flex-wrap justify-end">
          <button
            type="button"
            className="scorp-btn-secondary text-xs"
            onClick={() => setExpandAll((v) => !v)}
          >
            {expandAll ? facadeCode.collapseAll : facadeCode.expandAll}
          </button>
        </div>
      ) : null}

      {hits.map((hit) => (
        <CodeSearchResultCard
          key={hit.id}
          hit={hit}
          highlightTerms={highlightTerms}
          corpusKey={corpusKey}
          pinMatter={pinMatter}
          articleHref={`/portal/code/article/${hit.slug}?${articleReturnQs}`}
          libraryQs={libraryQs}
          neighbors={neighborsBySlug[hit.slug]}
          pinned={pinnedIds.has(hit.id)}
          onTogglePin={() => onTogglePin(hit.id)}
          forceExpanded={expandAll}
        />
      ))}
    </div>
  );
}