"use client";

import { useState } from "react";

export function ConfirmDestructiveAction({
  title,
  description,
  confirmLabel,
  buttonLabel,
  busy,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  buttonLabel: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  const [typed, setTyped] = useState("");
  const ok = typed.trim() === confirmLabel.trim();

  return (
    <div className="portal-card border border-red-500/30 p-6 space-y-3">
      <h2 className="text-sm font-medium text-red-200">{title}</h2>
      <p className="text-xs text-[var(--scorp-muted)]">{description}</p>
      <label className="block text-xs text-[var(--scorp-muted)]">
        Saisissez <strong className="text-white">{confirmLabel}</strong> pour confirmer
        <input
          className="portal-field mt-1"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
        />
      </label>
      <button
        type="button"
        disabled={!ok || busy}
        className="rounded border border-red-400/50 px-4 py-2 text-sm text-red-100 hover:bg-red-950/40 disabled:opacity-40"
        onClick={() => void onConfirm()}
      >
        {busy ? "Suppression…" : buttonLabel}
      </button>
    </div>
  );
}