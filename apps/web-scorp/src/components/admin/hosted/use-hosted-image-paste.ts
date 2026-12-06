"use client";

import { useEffect } from "react";
import { extractImageFileFromClipboard } from "@/lib/hosted-asset/extract-clipboard-image";

function isEditablePasteTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable=true]"));
}

type Options = {
  enabled: boolean;
  uploading: boolean;
  onFile: (file: File) => void;
  onPasteEmpty?: () => void;
  onPasteBusy?: () => void;
};

export function useHostedImagePaste({
  enabled,
  uploading,
  onFile,
  onPasteEmpty,
  onPasteBusy,
}: Options) {
  useEffect(() => {
    if (!enabled) return;

    function onPaste(e: ClipboardEvent) {
      if (isEditablePasteTarget(e.target)) return;
      const data = e.clipboardData;
      if (!data) return;

      const file = extractImageFileFromClipboard(data);
      if (!file) {
        const hasFiles = [...(data.items ?? [])].some((i) => i.kind === "file");
        if (hasFiles) onPasteEmpty?.();
        return;
      }

      e.preventDefault();
      if (uploading) {
        onPasteBusy?.();
        return;
      }
      onFile(file);
    }

    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [enabled, uploading, onFile, onPasteEmpty, onPasteBusy]);
}