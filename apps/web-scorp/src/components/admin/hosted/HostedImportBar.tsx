"use client";

import { useRef, useState } from "react";
import { facadeAdminHosted } from "@/content/facade";
import { extractImageFileFromClipboard } from "@/lib/hosted-asset/extract-clipboard-image";

export function HostedImportBar({
  currentFolderLabel,
  importLabel,
  onImportLabelChange,
  importUrl,
  onImportUrlChange,
  uploading,
  importError,
  onFile,
  onImportUrl,
  onPickFile,
}: {
  currentFolderLabel: string;
  importLabel: string;
  onImportLabelChange: (v: string) => void;
  importUrl: string;
  onImportUrlChange: (v: string) => void;
  uploading: boolean;
  importError: string | null;
  onFile: (file: File, source: "FILE" | "PASTE") => void;
  onImportUrl: () => void;
  onPickFile: () => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const pasteRef = useRef<HTMLTextAreaElement>(null);

  function pickImageFile(fileList: FileList | null | undefined) {
    const f = fileList?.[0];
    if (f && (f.type.startsWith("image/") || !f.type)) onFile(f, "FILE");
  }

  return (
    <section className="portal-card p-4">
      <p className="text-xs text-[var(--scorp-muted)]">
        {facadeAdminHosted.importDestPrefix}{" "}
        <span className="text-white">{currentFolderLabel}</span>
      </p>
      <p className="mt-1 text-[11px] text-[var(--scorp-muted)]">{facadeAdminHosted.pasteClickHint}</p>

      <textarea
        ref={pasteRef}
        readOnly
        tabIndex={0}
        aria-label={facadeAdminHosted.pasteZone}
        placeholder={facadeAdminHosted.pasteZone}
        className={`mt-2 min-h-[4rem] w-full resize-none rounded border border-dashed bg-transparent px-3 py-2 text-center text-sm transition-colors ${
          dragOver
            ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
            : "border-[var(--portal-border)] text-[var(--scorp-muted)]"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (uploading) return;
          pickImageFile(e.dataTransfer.files);
        }}
        onPaste={(e) => {
          if (uploading) return;
          const file = extractImageFileFromClipboard(e.clipboardData);
          if (file) {
            e.preventDefault();
            onFile(file, "PASTE");
          }
        }}
        onClick={() => pasteRef.current?.focus()}
      />

      {uploading ? (
        <p className="mt-2 text-xs text-[var(--scorp-gold)]">{facadeAdminHosted.uploading}</p>
      ) : null}
      {importError ? <p className="mt-2 text-xs text-red-400">{importError}</p> : null}

      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="block text-xs text-[var(--scorp-muted)]">
          {facadeAdminHosted.labelOptional}
          <input
            type="text"
            value={importLabel}
            onChange={(e) => onImportLabelChange(e.target.value)}
            disabled={uploading}
            className="mt-1 block w-48 max-w-full rounded border border-[var(--portal-border)] bg-transparent px-2 py-1.5 text-sm"
          />
        </label>
        <button type="button" disabled={uploading} className="hosted-btn-sm scorp-btn-ghost" onClick={onPickFile}>
          {facadeAdminHosted.pickFile}
        </button>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs text-[var(--scorp-gold)]">
          {facadeAdminHosted.importUrl}
        </summary>
        <form
          className="mt-2 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onImportUrl();
          }}
        >
          <input
            type="url"
            value={importUrl}
            onChange={(e) => onImportUrlChange(e.target.value)}
            placeholder={facadeAdminHosted.urlPlaceholder}
            disabled={uploading}
            className="min-w-[12rem] flex-1 rounded border border-[var(--portal-border)] bg-transparent px-3 py-2 text-sm"
          />
          <button type="submit" disabled={uploading || !importUrl.trim()} className="scorp-btn-primary text-sm">
            {facadeAdminHosted.importUrlSubmit}
          </button>
        </form>
      </details>
    </section>
  );
}