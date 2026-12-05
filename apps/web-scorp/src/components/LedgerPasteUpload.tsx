"use client";

import { useRef, useState } from "react";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  parentType: string;
  parentId: string;
};

export function LedgerPasteUpload({ action, parentType, parentId }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function submitFile(file: File) {
    const fd = new FormData();
    fd.set("parentType", parentType);
    fd.set("parentId", parentId);
    fd.set("file", file);
    setBusy(true);
    try {
      await action(fd);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 rounded border border-dashed border-[var(--ledger-accent)] p-4">
      <p className="text-xs text-[var(--scorp-muted)]">Coller une image (Ctrl+V) ou choisir un fichier</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="mt-2 text-xs"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void submitFile(f);
        }}
      />
      <textarea
        className="mt-2 min-h-[48px] w-full text-xs"
        placeholder="Cliquez ici puis collez une capture"
        disabled={busy}
        onPaste={async (e) => {
          const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
          if (!item) return;
          e.preventDefault();
          const file = item.getAsFile();
          if (file) await submitFile(file);
        }}
      />
    </div>
  );
}
