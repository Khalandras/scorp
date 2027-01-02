"use client";

import { useCallback, type KeyboardEvent } from "react";

type Props = {
  value: string;
  onChange: (next: string) => void;
  matchCount: number;
  totalCount: number;
  placeholder?: string;
  onClear?: () => void;
  className?: string;
  label?: string;
};

export function LiveSearchInput({
  value,
  onChange,
  matchCount,
  totalCount,
  placeholder = "Rechercher…",
  onClear,
  className = "",
  label = "Recherche",
}: Props) {
  const clear = useCallback(() => {
    onChange("");
    onClear?.();
  }, [onChange, onClear]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      clear();
    }
  };

  return (
    <div className={`flex min-w-[12rem] flex-1 flex-col gap-1 ${className}`}>
      <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
      <div className="relative flex items-center gap-2">
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="font-portal-mono w-full rounded border border-[var(--portal-border)] bg-black/30 px-3 py-2 pr-20 text-sm text-ellipsis text-white placeholder:text-[var(--scorp-muted)] focus:border-[color-mix(in_srgb,var(--scorp-gold)_40%,transparent)]"
          aria-label={label}
        />
        <span className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 tabular-nums text-xs text-[var(--scorp-muted)]">
          {matchCount} / {totalCount}
        </span>
        {value ? (
          <button
            type="button"
            onClick={clear}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-sm text-[var(--scorp-muted)] hover:text-white"
            aria-label="Effacer la recherche"
          >
            ×
          </button>
        ) : null}
      </div>
    </div>
  );
}