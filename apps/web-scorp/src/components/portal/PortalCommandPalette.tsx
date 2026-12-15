"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizeForSearch } from "@/lib/portal/search-normalize";
import type { CommandPaletteTool } from "@/lib/portal-nav";
import { useReducedMotion } from "@/lib/use-reduced-motion";

type Item = {
  id: string;
  label: string;
  href: string;
  group: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  ledgerAccess?: boolean;
  staticTools: CommandPaletteTool[];
};

export function PortalCommandPalette({ open, onClose, ledgerAccess, staticTools }: Props) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [remote, setRemote] = useState<Item[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQ("");
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    if (!open || q.trim().length < 1) {
      setRemote([]);
      return;
    }
    const ac = new AbortController();
    const t = window.setTimeout(() => {
      void fetch(`/api/portal/command-search?q=${encodeURIComponent(q.trim())}`, {
        signal: ac.signal,
      })
        .then((r) => r.json())
        .then((d) => {
          const rows: Item[] = [
            ...(d.matters as { id: string; label: string; href: string }[]).map((m) => ({
              ...m,
              group: "Affaires",
            })),
            ...(d.clients as { id: string; label: string; href: string }[]).map((c) => ({
              ...c,
              group: "Clients",
            })),
            ...(d.orgs as { id: string; label: string; href: string }[]).map((o) => ({
              ...o,
              group: "Entreprises",
            })),
          ];
          setRemote(rows);
        })
        .catch(() => setRemote([]));
    }, 120);
    return () => {
      ac.abort();
      window.clearTimeout(t);
    };
  }, [open, q]);

  const ledgerCommand: Item[] = useMemo(() => {
    if (!ledgerAccess) return [];
    const needle = normalizeForSearch(q);
    if (needle && !needle.includes("registre") && !needle.includes("ledger")) {
      if (!q.startsWith(">")) return [];
    }
    return [
      {
        id: "ledger",
        label: "> SR · session",
        href: "/ledger/unlock",
        group: "Commande",
      },
    ];
  }, [ledgerAccess, q]);

  const filteredStatic = useMemo(() => {
    const needle = normalizeForSearch(q);
    if (!needle) return staticTools;
    return staticTools.filter((t) => normalizeForSearch(t.label).includes(needle));
  }, [q, staticTools]);

  const items = useMemo(
    () => [...ledgerCommand, ...filteredStatic, ...remote],
    [ledgerCommand, filteredStatic, remote],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [items.length, q]);

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-sm"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="portal-card w-full max-w-lg overflow-hidden border border-[var(--portal-border)] shadow-2xl"
        role="dialog"
        aria-label="Recherche rapide"
      >
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Affaire, client, outil…"
          className="font-portal-mono w-full border-b border-[var(--portal-border)] bg-black/40 px-4 py-3 text-sm text-white outline-none"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              onClose();
              return;
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((i) => Math.min(i + 1, items.length - 1));
              return;
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((i) => Math.max(i - 1, 0));
              return;
            }
            if (e.key === "Enter" && items[activeIndex]) {
              e.preventDefault();
              go(items[activeIndex].href);
            }
          }}
        />
        <ul className="max-h-[50vh] overflow-y-auto py-2" role="listbox">
          {items.length === 0 ? (
            <li className="px-4 py-3 text-xs text-[var(--scorp-muted)]">Aucun résultat.</li>
          ) : (
            items.map((item, i) => (
              <li key={`${item.group}-${item.id}-${item.href}`}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === activeIndex}
                  className={`flex w-full flex-col px-4 py-2 text-left text-sm transition-colors ${
                    i === activeIndex
                      ? "bg-[color-mix(in_srgb,var(--scorp-gold)_14%,transparent)] text-white"
                      : "text-[var(--scorp-muted)] hover:bg-white/5"
                  } ${reduce ? "" : ""}`}
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => go(item.href)}
                >
                  <span className="text-[10px] uppercase tracking-wider text-[var(--portal-cyber-accent-dim)]">
                    {item.group}
                  </span>
                  <span>{item.label}</span>
                </button>
              </li>
            ))
          )}
        </ul>
        <p className="border-t border-[var(--portal-border)] px-4 py-2 text-[10px] text-[var(--scorp-muted)]">
          ↑ ↓ · Entrée · Échap
        </p>
      </div>
    </div>
  );
}

export function usePortalCommandPaletteHotkey(onOpen: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpen]);
}