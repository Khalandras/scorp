"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { facadeCode } from "@/content/facade";
import { WORK_ALL, type LegalWorkKey } from "@/lib/legal/works";
import { workLabel } from "@/lib/legal/works";
import { highlightExcerpt } from "@/lib/legal/legal-search-highlight";

type SuggestHit = {
  slug: string;
  reference: string;
  title: string;
  workKey: string;
  preview?: string;
  excerpt?: string;
};

export function CodeSearchPanel({
  defaultQ = "",
  work,
  pinMatter,
  scopeAll: initialScopeAll = false,
  corpusKey,
  embedded = false,
}: {
  defaultQ?: string;
  work: LegalWorkKey;
  pinMatter?: string;
  scopeAll?: boolean;
  corpusKey: string;
  embedded?: boolean;
}) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(defaultQ);
  const [scopeAll, setScopeAll] = useState(initialScopeAll);
  const [hits, setHits] = useState<SuggestHit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scope = scopeAll ? "all" : "work";
  const workParam = scopeAll ? WORK_ALL : work;

  const fetchSuggest = useCallback(
    async (query: string) => {
      if (query.trim().length < 2) {
        setHits([]);
        return;
      }
      const p = new URLSearchParams({ q: query, scope, limit: "10" });
      p.set("corpus", corpusKey);
      if (!scopeAll) p.set("work", work);
      const res = await fetch(`/api/portal/code/search?${p.toString()}`);
      if (!res.ok) {
        setHits([]);
        return;
      }
      const data = (await res.json()) as { hits: SuggestHit[] };
      setHits(data.hits ?? []);
      setOpen((data.hits?.length ?? 0) > 0);
      setActive(0);
    },
    [scope, scopeAll, work, corpusKey],
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggest(q), 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q, fetchSuggest]);

  const libraryParams = () => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    p.set("work", workParam);
    p.set("corpus", corpusKey);
    if (pinMatter) p.set("pinMatter", pinMatter);
    return p;
  };

  const goLibrary = () => {
    router.push(`/portal/code?${libraryParams().toString()}`);
  };

  const askHref = () => {
    const p = libraryParams();
    return `/portal/code/ask?${p.toString()}`;
  };

  const pinQs = (() => {
    const p = new URLSearchParams();
    p.set("corpus", corpusKey);
    if (pinMatter) p.set("pinMatter", pinMatter);
    return `?${p.toString()}`;
  })();

  return (
    <div className="portal-card scorp-card-lift relative mt-6 p-4">
      <p className="mb-3 text-xs text-[var(--scorp-muted)]">{facadeCode.searchHint}</p>
      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-xs text-[var(--scorp-muted)]">
          <input
            type="checkbox"
            checked={scopeAll}
            onChange={(e) => setScopeAll(e.target.checked)}
          />
          {facadeCode.scopeAllLabel}
        </label>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => hits.length > 0 && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, hits.length));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            }
            if (e.key === "Enter") {
              e.preventDefault();
              if (open && active < hits.length && hits[active]) {
                router.push(`/portal/code/article/${hits[active]!.slug}${pinQs}`);
                return;
              }
              goLibrary();
            }
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={facadeCode.searchPlaceholder}
          className="scorp-field min-w-[12rem] flex-1"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          autoComplete="off"
        />
        <button type="button" onClick={goLibrary} className="scorp-btn-primary min-h-[38px] shrink-0 px-4 text-sm">
          {facadeCode.searchSubmit}
        </button>
        <Link href={askHref()} className="scorp-btn-secondary inline-flex min-h-[38px] items-center px-3 text-sm">
          {facadeCode.quickSynthesis}
        </Link>
      </div>
      {open && (hits.length > 0 || q.trim().length >= 2) ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-4 right-4 top-[calc(100%-0.5rem)] z-20 mt-1 max-h-80 overflow-y-auto rounded border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-lg"
        >
          {hits.map((h, i) => {
            const preview = h.preview ?? h.excerpt ?? "";
            return (
              <li key={h.slug} role="option" aria-selected={i === active}>
                <Link
                  href={`/portal/code/article/${h.slug}${pinQs}`}
                  className={`block px-3 py-2 text-sm hover:bg-[color-mix(in_srgb,var(--scorp-gold)_8%,transparent)] ${
                    i === active ? "bg-[color-mix(in_srgb,var(--scorp-gold)_8%,transparent)]" : ""
                  }`}
                  onClick={() => setOpen(false)}
                >
                  <span className="text-[var(--scorp-gold)]">{h.reference}</span>
                  <span className="text-[var(--scorp-muted)]"> · </span>
                  {h.title}
                  <span className="ml-2 text-xs text-[var(--scorp-muted)]">({workLabel(h.workKey)})</span>
                  {preview ? (
                    <p
                      className="mt-1 line-clamp-2 text-xs text-[var(--scorp-muted)]"
                      dangerouslySetInnerHTML={{
                        __html: highlightExcerpt(preview, q.split(/\s+/).filter((w) => w.length > 2)),
                      }}
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
          <li role="option">
            <button
              type="button"
              className="w-full px-3 py-2 text-left text-xs text-[var(--scorp-gold)] hover:bg-white/5"
              onClick={() => {
                setOpen(false);
                goLibrary();
              }}
            >
              {facadeCode.seeAllResults}
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}