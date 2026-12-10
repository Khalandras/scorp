"use client";

import { useRouter } from "next/navigation";
import {
  corpusCookieName,
  type CorpusRegistryEntry,
  type LegalCorpusKey,
} from "@/lib/legal/legal-corpus-shared";

function setCorpusCookie(key: LegalCorpusKey) {
  const name = corpusCookieName();
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `${name}=${encodeURIComponent(key)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function CodeCorpusSwitcher({
  corpora,
  activeCorpusKey,
  searchString,
}: {
  corpora: Pick<CorpusRegistryEntry, "corpusKey" | "label" | "shortLabel" | "deprecated">[];
  activeCorpusKey: LegalCorpusKey;
  /** Query string actuelle sans corpus (ex. work=…&q=…) */
  searchString?: string;
}) {
  const router = useRouter();
  const active = corpora.find((c) => c.corpusKey === activeCorpusKey);
  const isLegacy = active?.deprecated === true || activeCorpusKey === "seven-wl-legacy";

  return (
    <div className="portal-card mt-4 flex flex-wrap items-center gap-3 p-4">
      <label htmlFor="legal-corpus-select" className="text-xs uppercase tracking-wider text-[var(--scorp-muted)]">
        Édition du code
      </label>
      <select
        id="legal-corpus-select"
        className="scorp-focus-ring rounded border border-[var(--portal-border)] bg-[var(--portal-bg)] px-3 py-2 text-sm text-[var(--scorp-text)]"
        value={activeCorpusKey}
        onChange={(e) => {
          const key = e.target.value as LegalCorpusKey;
          setCorpusCookie(key);
          const p = new URLSearchParams(searchString ?? "");
          p.set("corpus", key);
          router.push(`/portal/code?${p.toString()}`);
        }}
      >
        {corpora.map((c) => (
          <option key={c.corpusKey} value={c.corpusKey}>
            {c.shortLabel} · {c.label}
          </option>
        ))}
      </select>
      {isLegacy ? (
        <p className="text-xs text-[var(--scorp-muted)]">
          Édition historique, utile pour comparer avec l&apos;édition intégrale.
        </p>
      ) : null}
    </div>
  );
}