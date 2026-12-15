"use client";

import type { ReactNode } from "react";

export type PortalSearchSuggestRow = {
  id: string;
  primary: string;
  secondary?: string;
};

type Props = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (next: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
  pendingHint?: ReactNode;
  suggestions?: PortalSearchSuggestRow[];
  onPickSuggestion?: (row: PortalSearchSuggestRow) => void;
  renderSuggestion?: (row: PortalSearchSuggestRow) => ReactNode;
  className?: string;
  inputClassName?: string;
};

export function PortalSearchField({
  label,
  placeholder,
  value,
  onChange,
  onKeyDown,
  onBlur,
  pendingHint,
  suggestions,
  onPickSuggestion,
  renderSuggestion,
  className = "",
  inputClassName = "portal-field min-h-[44px] w-full",
}: Props) {
  const showSuggest = suggestions && suggestions.length > 0 && value.trim().length >= 2;

  return (
    <div className={`relative flex min-w-[160px] flex-1 flex-col gap-1 ${className}`}>
      <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        placeholder={placeholder}
        className={inputClassName}
        autoComplete="off"
      />
      {pendingHint}
      {showSuggest ? (
        <ul
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-auto rounded border border-white/15 bg-[#1a1c22] py-1 shadow-lg"
          role="listbox"
        >
          {suggestions.map((row) => (
            <li key={row.id} role="option">
              {renderSuggestion ? (
                <div
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onPickSuggestion?.(row)}
                >
                  {renderSuggestion(row)}
                </div>
              ) : (
                <button
                  type="button"
                  className="block min-h-[40px] w-full px-3 py-2 text-left text-xs text-white hover:bg-white/10"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onPickSuggestion?.(row)}
                >
                  <span className="font-medium">{row.primary}</span>
                  {row.secondary ? (
                    <span className="mt-0.5 block text-[var(--scorp-muted)]">{row.secondary}</span>
                  ) : null}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}