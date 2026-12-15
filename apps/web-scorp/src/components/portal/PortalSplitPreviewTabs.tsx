"use client";

import { useState, type ReactNode } from "react";

export type SplitPreviewPane = "form" | "preview";

export function useSplitPreviewPane(defaultPane: SplitPreviewPane = "form") {
  return useState<SplitPreviewPane>(defaultPane);
}

export function PortalSplitPreviewTabBar({
  pane,
  onPaneChange,
  previewLabel = "Aperçu document",
}: {
  pane: SplitPreviewPane;
  onPaneChange: (p: SplitPreviewPane) => void;
  previewLabel?: string;
}) {
  return (
    <div
      className="sticky top-[var(--portal-sticky-top,0)] z-30 -mx-1 mb-4 border-b border-[var(--portal-border)] bg-[color-mix(in_srgb,var(--portal-cyber-bg)_94%,transparent)] px-1 py-2 backdrop-blur-sm lg:hidden"
      role="tablist"
      aria-label="Formulaire ou aperçu"
    >
      <div className="flex gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={pane === "form"}
          className={`min-h-[38px] flex-1 rounded border px-3 text-xs font-medium transition-colors ${
            pane === "form"
              ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
              : "border-[var(--portal-border)] text-[var(--scorp-muted)]"
          }`}
          onClick={() => onPaneChange("form")}
        >
          Formulaire
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pane === "preview"}
          className={`min-h-[38px] flex-1 rounded border px-3 text-xs font-medium transition-colors ${
            pane === "preview"
              ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
              : "border-[var(--portal-border)] text-[var(--scorp-muted)]"
          }`}
          onClick={() => onPaneChange("preview")}
        >
          {previewLabel}
        </button>
      </div>
    </div>
  );
}

export function splitPaneClass(pane: SplitPreviewPane, which: SplitPreviewPane): string {
  if (pane === which) return "min-w-0 block";
  return "hidden lg:block";
}

export function PortalSplitPreviewShell({
  pane,
  onPaneChange,
  previewLabel,
  form,
  preview,
  gridClassName,
}: {
  pane: SplitPreviewPane;
  onPaneChange: (p: SplitPreviewPane) => void;
  previewLabel?: string;
  form: ReactNode;
  preview: ReactNode;
  gridClassName: string;
}) {
  return (
    <>
      <PortalSplitPreviewTabBar pane={pane} onPaneChange={onPaneChange} previewLabel={previewLabel} />
      <div className={gridClassName}>
        <div className={splitPaneClass(pane, "form")}>{form}</div>
        <div className={splitPaneClass(pane, "preview")}>{preview}</div>
      </div>
    </>
  );
}