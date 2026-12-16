"use client";

import { useCallback, useEffect, useState } from "react";
import { CodeSearchResultsList } from "@/components/portal/code/CodeSearchResultsList";
import type { CodeResultHit } from "@/components/portal/code/CodeSearchResultCard";
import { notifyCodePinsChanged } from "@/components/portal/code/CodePinnedBar";

export function CodeSearchResultsWithPins(props: {
  hits: CodeResultHit[];
  highlightTerms: string[];
  corpusKey: string;
  pinMatter?: string;
  articleHrefFor: (slug: string) => string;
  libraryQs: string;
  neighborsBySlug: Record<string, { prev?: { slug: string; reference: string }; next?: { slug: string; reference: string } }>;
}) {
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());

  const loadPins = useCallback(async () => {
    const res = await fetch(`/api/portal/code/pins?corpus=${encodeURIComponent(props.corpusKey)}`);
    if (!res.ok) return;
    const data = (await res.json()) as { pins: { legalArticleId: string }[] };
    setPinnedIds(new Set((data.pins ?? []).map((p) => p.legalArticleId)));
  }, [props.corpusKey]);

  useEffect(() => {
    void loadPins();
  }, [loadPins]);

  async function onTogglePin(legalArticleId: string) {
    if (pinnedIds.has(legalArticleId)) {
      await fetch(`/api/portal/code/pins?legalArticleId=${encodeURIComponent(legalArticleId)}`, {
        method: "DELETE",
      });
      setPinnedIds((prev) => {
        const n = new Set(prev);
        n.delete(legalArticleId);
        return n;
      });
    } else {
      await fetch("/api/portal/code/pins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ legalArticleId, corpusKey: props.corpusKey }),
      });
      setPinnedIds((prev) => new Set(prev).add(legalArticleId));
    }
    notifyCodePinsChanged();
  }

  return (
    <CodeSearchResultsList
      {...props}
      pinnedIds={pinnedIds}
      onTogglePin={onTogglePin}
    />
  );
}