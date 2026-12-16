"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { facadeCode } from "@/content/facade";

type PinRow = { legalArticleId: string; slug: string; reference: string; title: string };

function articleHref(slug: string, articleReturnQs: string) {
  return `/portal/code/article/${slug}?${articleReturnQs}`;
}

export function CodePinnedBar({
  corpusKey,
  articleReturnQs,
}: {
  corpusKey: string;
  articleReturnQs: string;
}) {
  const [pins, setPins] = useState<PinRow[]>([]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/code/pins?corpus=${encodeURIComponent(corpusKey)}`);
    if (!res.ok) return;
    const data = (await res.json()) as { pins: PinRow[] };
    setPins(data.pins ?? []);
  }, [corpusKey]);

  useEffect(() => {
    void load();
    const onRefresh = () => void load();
    window.addEventListener("code-pins-changed", onRefresh);
    return () => window.removeEventListener("code-pins-changed", onRefresh);
  }, [load]);

  if (pins.length === 0) return null;

  return (
    <div className="portal-card mt-4 p-3">
      <p className="text-xs font-medium text-[var(--scorp-gold)]">{facadeCode.pinnedBarTitle}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {pins.map((p) => (
          <li key={p.legalArticleId}>
            <Link
              href={articleHref(p.slug, articleReturnQs)}
              className="rounded border border-[var(--scorp-border)] px-2 py-1 text-xs text-[var(--scorp-text)] hover:border-[var(--scorp-gold)]"
            >
              {p.reference}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function notifyCodePinsChanged() {
  window.dispatchEvent(new Event("code-pins-changed"));
}