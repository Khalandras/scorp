"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ledgerLinkKindLabels,
  ledgerNodeKindLabels,
} from "@/lib/ledger/ledger-graph-labels";
import type { LedgerLinkKind, LedgerNodeKind } from "@/lib/ledger/ledger-graph";

const legendNodes: LedgerNodeKind[] = ["person", "vehicle", "group", "place", "matter"];
const legendLinks: LedgerLinkKind[] = ["owns", "member_of", "matter_link", "co_sighting"];

export function LedgerGraphHud({
  canWrite,
  truncated,
  onAddNode,
  onAddLink,
  onAddSighting,
}: {
  canWrite: boolean;
  truncated: boolean;
  onAddNode: () => void;
  onAddLink: () => void;
  onAddSighting: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [addOpen, setAddOpen] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!addOpen) return;
    const close = (e: MouseEvent) => {
      if (addRef.current && !addRef.current.contains(e.target as Node)) setAddOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [addOpen]);

  const onSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const next = new URLSearchParams(searchParams.toString());
      const trimmed = q.trim();
      if (trimmed) next.set("q", trimmed);
      else next.delete("q");
      next.delete("focus");
      next.delete("type");
      router.push(`/ledger?${next.toString()}`);
    },
    [q, router, searchParams],
  );

  return (
    <header className="ledger-constellation-hud z-10 flex shrink-0 flex-wrap items-center gap-2 border-b border-[var(--ledger-border)] bg-[color-mix(in_srgb,var(--ledger-bg)_88%,transparent)] px-3 py-2 backdrop-blur-sm">
      <h1 className="font-display text-sm text-[var(--ledger-accent)]">Constellation</h1>
      <form onSubmit={onSearch} className="flex min-w-[10rem] flex-1 gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Plaque ou nom"
          className="flex-1 font-mono text-xs"
        />
        <button type="submit" className="ledger-btn text-xs">
          Focus
        </button>
      </form>

      {canWrite ? (
        <div ref={addRef} className="relative">
          <button
            type="button"
            onClick={() => setAddOpen((v) => !v)}
            className="ledger-btn text-xs"
          >
            Ajouter
          </button>
          {addOpen ? (
            <AddMenu
              onNode={() => {
                setAddOpen(false);
                onAddNode();
              }}
              onLink={() => {
                setAddOpen(false);
                onAddLink();
              }}
              onSighting={() => {
                setAddOpen(false);
                onAddSighting();
              }}
            />
          ) : null}
        </div>
      ) : null}

      {truncated ? (
        <span className="text-xs text-[var(--ledger-muted)]">Réseau tronqué</span>
      ) : null}

      <div className="hidden flex-wrap items-center gap-3 text-[10px] text-[var(--ledger-muted)] lg:flex">
        {legendNodes.map((k) => (
          <span key={k} className="flex items-center gap-1">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: `var(--ledger-node-${k})` }}
            />
            {ledgerNodeKindLabels[k]}
          </span>
        ))}
        <span className="mx-1 opacity-30">|</span>
        {legendLinks.map((k) => (
          <span key={k} className="flex items-center gap-1">
            <span
              className="inline-block h-0.5 w-4"
              style={{ background: `var(--ledger-link-${k})` }}
            />
            {ledgerLinkKindLabels[k]}
          </span>
        ))}
      </div>
    </header>
  );
}

function AddMenu({
  onNode,
  onLink,
  onSighting,
}: {
  onNode: () => void;
  onLink: () => void;
  onSighting: () => void;
}) {
  return (
    <div className="absolute right-0 top-full z-30 mt-1 min-w-[9rem] border border-[var(--ledger-border)] bg-[var(--ledger-surface)] py-1 shadow-lg">
      <button
        type="button"
        onClick={onNode}
        className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[color-mix(in_srgb,var(--ledger-accent)_12%,transparent)]"
      >
        Nœud
      </button>
      <button
        type="button"
        onClick={onLink}
        className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[color-mix(in_srgb,var(--ledger-accent)_12%,transparent)]"
      >
        Connexion
      </button>
      <button
        type="button"
        onClick={onSighting}
        className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[color-mix(in_srgb,var(--ledger-accent)_12%,transparent)]"
      >
        Observation
      </button>
    </div>
  );
}