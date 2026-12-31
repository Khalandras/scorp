"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CodeFacetChips } from "@/components/portal/code/CodeFacetChips";
import { CodeSearchPanel } from "@/components/portal/CodeSearchPanel";
import { facadeCode } from "@/content/facade";
import type { LegalWorkKey } from "@/lib/legal/works";

export function CodeLibraryToolbar({
  work,
  workTab,
  pinMatter,
  scopeAll,
  showRaw,
  defaultQ,
  corpusKey,
}: {
  work: LegalWorkKey;
  workTab: string;
  pinMatter?: string;
  scopeAll: boolean;
  showRaw: boolean;
  defaultQ?: string;
  corpusKey: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const toggleRaw = () => {
    const p = new URLSearchParams(params.toString());
    if (showRaw) p.delete("raw");
    else p.set("raw", "1");
    router.push(`${pathname}?${p.toString()}`);
  };

  return (
    <div className="portal-code-toolbar portal-card scorp-card-lift relative mt-6 min-w-0 p-4">
      <CodeSearchPanel
        embedded
        defaultQ={defaultQ}
        work={work}
        pinMatter={pinMatter}
        scopeAll={scopeAll}
        corpusKey={corpusKey}
      />
      <CodeFacetChips
        work={workTab}
        pinMatter={pinMatter}
        corpusKey={corpusKey}
        currentQ={defaultQ}
        className="mt-4"
      />
      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-[var(--scorp-muted)]">
        <input type="checkbox" checked={showRaw} onChange={toggleRaw} />
        {facadeCode.showTechnicalRowsLabel}
      </label>
    </div>
  );
}