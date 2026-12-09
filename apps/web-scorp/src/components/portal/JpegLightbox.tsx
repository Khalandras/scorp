"use client";

import { useCallback, useEffect, useState } from "react";

/** @deprecated Préférer JpegLightboxModal + useJpegLightbox */
export function JpegLightbox({
  pages,
  open,
  onClose,
  startIndex = 0,
}: {
  pages: { src: string; label?: string }[];
  open: boolean;
  onClose: () => void;
  startIndex?: number;
}) {
  const [index, setIndex] = useState(startIndex);
  const [zoom, setZoom] = useState<100 | 150>(100);

  useEffect(() => {
    if (open) setIndex(startIndex);
  }, [open, startIndex]);

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (!open) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(pages.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    },
    [open, onClose, pages.length],
  );

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKey]);

  if (!open || pages.length === 0) return null;
  const page = pages[index]!;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/90 p-4"
      role="dialog"
      aria-modal
    >
      <div className="flex items-center justify-between text-xs text-white">
        <span>
          {page.label ?? `Page ${index + 1}`} / {pages.length}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={() => setZoom((z) => (z === 100 ? 150 : 100))}>
            Zoom {zoom} %
          </button>
          <button type="button" onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
      <div className="mt-4 flex flex-1 items-center justify-center overflow-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={page.src}
          alt=""
          className="max-h-full object-contain"
          style={{ width: zoom === 150 ? "150%" : "100%" }}
        />
      </div>
    </div>
  );
}