"use client";

const KEY = "scorp-matters-view";

export type MattersViewMode = "list" | "kanban";

export function readMattersViewMode(): MattersViewMode {
  if (typeof window === "undefined") return "list";
  try {
    return sessionStorage.getItem(KEY) === "kanban" ? "kanban" : "list";
  } catch {
    return "list";
  }
}

export function MattersViewToggle({
  value,
  onChange,
}: {
  value: MattersViewMode;
  onChange: (v: MattersViewMode) => void;
}) {
  return (
    <div className="flex gap-1 rounded border border-[var(--scorp-border)] p-0.5 text-xs">
      {(["list", "kanban"] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          className={`rounded px-2 py-1 ${value === mode ? "bg-[var(--scorp-gold)]/15 text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)]"}`}
          onClick={() => {
            try {
              sessionStorage.setItem(KEY, mode);
            } catch {
              /* ignore */
            }
            onChange(mode);
          }}
        >
          {mode === "list" ? "Liste" : "Kanban"}
        </button>
      ))}
    </div>
  );
}