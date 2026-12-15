"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JpegPreviewFrame } from "@/components/portal/JpegPreviewFrame";

const SWIPE_MIN_PX = 48;

export function JpegLightboxModal({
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
  const touchStartX = useRef<number | null>(null);
  const lastTap = useRef(0);

  useEffect(() => {
    if (open) {
      setIndex(startIndex);
      setZoom(100);
    }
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

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(pages.length - 1, i + 1));
  }, [pages.length]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null;
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const start = touchStartX.current;
      touchStartX.current = null;
      if (start == null || pages.length < 2) return;
      const end = e.changedTouches[0]?.clientX;
      if (end == null) return;
      const delta = end - start;
      if (delta > SWIPE_MIN_PX) goPrev();
      else if (delta < -SWIPE_MIN_PX) goNext();
    },
    [goNext, goPrev, pages.length],
  );

  const onDoubleTapZone = useCallback(() => {
    const now = Date.now();
    if (now - lastTap.current < 320) {
      setZoom((z) => (z === 100 ? 150 : 100));
      lastTap.current = 0;
      return;
    }
    lastTap.current = now;
  }, []);

  if (!open || pages.length === 0) return null;
  const page = pages[index]!;
  const downloadName =
    (page.label?.replace(/[^\w.-]+/g, "_").slice(0, 80) || `page-${index + 1}`) + ".jpg";

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/90 p-4"
      role="dialog"
      aria-modal
      aria-label="Aperçu document JPEG"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white">
        <span>
          {page.label ?? `Page ${index + 1}`} / {pages.length}
        </span>
        <div className="flex flex-wrap gap-2">
          {pages.length > 1 ? (
            <>
              <button
                type="button"
                className="min-h-[40px] rounded border border-white/25 px-3.5 disabled:opacity-40"
                disabled={index <= 0}
                onClick={goPrev}
              >
                Préc.
              </button>
              <button
                type="button"
                className="min-h-[40px] rounded border border-white/25 px-3.5 disabled:opacity-40"
                disabled={index >= pages.length - 1}
                onClick={goNext}
              >
                Suiv.
              </button>
            </>
          ) : null}
          <button
            type="button"
            className="min-h-[40px] rounded border border-white/25 px-3.5"
            onClick={() => setZoom((z) => (z === 100 ? 150 : 100))}
          >
            Zoom {zoom} %
          </button>
          <a
            href={page.src}
            download={downloadName}
            className="inline-flex min-h-[40px] items-center rounded border border-white/25 px-3.5"
          >
            Télécharger JPEG
          </a>
          <button type="button" className="min-h-[40px] rounded border border-white/25 px-3.5" onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
      <div
        className="mt-4 flex flex-1 items-center justify-center overflow-auto touch-pan-y"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onClick={onDoubleTapZone}
      >
        <div
          className="origin-center transition-transform duration-200"
          style={{ transform: `scale(${zoom / 100})` }}
        >
          <JpegPreviewFrame src={page.src} alt={page.label} />
        </div>
      </div>
    </div>
  );
}