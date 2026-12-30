"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  formatQualCitationBlock,
  readCodeQualBasket,
  removeFromCodeQualBasket,
  type CodeQualItem,
} from "@/components/portal/code/code-qualification-storage";

export function CodeQualificationDrawer() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<CodeQualItem[]>([]);
  const [copied, setCopied] = useState(false);

  const sync = useCallback(() => setItems(readCodeQualBasket()), []);

  useEffect(() => {
    sync();
    const onChange = () => sync();
    window.addEventListener("scorp-code-qual-change", onChange);
    return () => window.removeEventListener("scorp-code-qual-change", onChange);
  }, [sync]);

  async function copyAll() {
    if (items.length === 0) return;
    try {
      await navigator.clipboard.writeText(formatQualCitationBlock(items));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  const sentenceQs =
    items.length > 0
      ? `?q=${encodeURIComponent(items.map((i) => i.reference).join(" "))}`
      : "";

  return (
    <>
      {items.length > 0 ? (
        <button
          type="button"
          className="portal-code-qual-fab scorp-btn-primary fixed bottom-6 right-4 px-4 py-2 text-xs shadow-lg min-[1280px]:bottom-8 min-[1280px]:right-8"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          Panier ({items.length})
        </button>
      ) : null}
      <aside
        className={`portal-code-qual-drawer portal-card fixed bottom-0 right-0 top-auto flex max-h-[min(70vh,32rem)] w-[min(20rem,calc(100vw-1.5rem))] flex-col border-l border-[var(--portal-border)] p-4 shadow-2xl min-[1280px]:top-24 min-[1280px]:max-h-[calc(100vh-8rem)] ${
          open ? "translate-x-0" : "translate-x-[calc(100%+1rem)]"
        }`}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--portal-border)] pb-2">
          <h3 className="text-sm font-medium text-white">Qualification</h3>
          <button type="button" className="scorp-focus-ring text-xs text-[var(--scorp-muted)]" onClick={() => setOpen(false)}>
            Fermer
          </button>
        </div>
        <p className="mt-2 text-[10px] text-[var(--scorp-muted)]">
          Stockage session uniquement. Épinglage dossier : ouvrir une fiche avec ?pinMatter= sur l&apos;URL affaire.
        </p>
        <ul className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto text-sm">
          {items.length === 0 ? (
            <li className="text-[var(--scorp-muted)]">Aucun article.</li>
          ) : (
            items.map((it) => (
              <li key={it.slug} className="flex items-start justify-between gap-2">
                <Link href={`/portal/code/article/${it.slug}`} className="scorp-link min-w-0 truncate">
                  {it.reference}
                </Link>
                <button
                  type="button"
                  className="shrink-0 text-[10px] text-[var(--scorp-muted)] hover:text-red-400"
                  onClick={() => removeFromCodeQualBasket(it.slug)}
                >
                  Retirer
                </button>
              </li>
            ))
          )}
        </ul>
        <div className="mt-3 flex flex-col gap-2 border-t border-[var(--portal-border)] pt-3">
          <button type="button" className="scorp-btn-ghost px-3 py-2 text-xs" onClick={() => void copyAll()} disabled={items.length === 0}>
            {copied ? "Bloc copié" : "Copier les citations"}
          </button>
          <Link href={`/portal/tools/sentence${sentenceQs}`} className="scorp-btn-ghost px-3 py-2 text-center text-xs">
            Ouvrir le calculateur
          </Link>
        </div>
      </aside>
    </>
  );
}