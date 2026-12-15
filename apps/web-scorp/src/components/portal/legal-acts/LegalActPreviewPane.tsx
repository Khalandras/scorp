"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JpegLightboxModal } from "@/components/portal/JpegLightboxModal";
import { isLegalActJpegUrlSameOrigin } from "@/lib/legal-acts/legal-act-page-url";

const DOC_WIDTH = 900;

export function LegalActPreviewPane({
  html,
  jpegPages,
}: {
  html: string;
  jpegPages?: { src: string; label?: string }[];
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(1);
  const [docHeight, setDocHeight] = useState(320);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [htmlLightbox, setHtmlLightbox] = useState(false);

  const measureIframe = useCallback(() => {
    const frame = iframeRef.current;
    const doc = frame?.contentDocument;
    if (!doc?.body) return;
    const h = Math.ceil(doc.documentElement.scrollHeight || doc.body.scrollHeight);
    if (h > 0) setDocHeight(h);
  }, []);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => {
      const w = Math.max(el.clientWidth - 8, 120);
      setScale(Math.min(1, w / DOC_WIDTH));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setDocHeight(320);
    const t = window.setTimeout(measureIframe, 80);
    return () => window.clearTimeout(t);
  }, [html, measureIframe]);

  const jpegUrlsLoadable =
    jpegPages?.length &&
    jpegPages.every((p) => isLegalActJpegUrlSameOrigin(p.src));

  const openViewer = () => {
    if (jpegUrlsLoadable) {
      setLightboxOpen(true);
    } else if (html) {
      setHtmlLightbox(true);
    }
  };

  if (!html) {
    return <p className="p-4 text-sm text-[var(--scorp-muted)]">Aperçu…</p>;
  }

  const scaledW = DOC_WIDTH * scale;
  const scaledH = docHeight * scale;

  return (
    <>
      <div ref={outerRef} className="h-auto w-full overflow-x-hidden p-2">
        <button
          type="button"
          onClick={openViewer}
          className="mx-auto block cursor-zoom-in rounded-sm text-left focus:outline focus:outline-2 focus:outline-[var(--scorp-gold)]"
          style={{ width: scaledW, height: scaledH }}
          aria-label="Ouvrir l’aperçu en plein écran"
        >
          <iframe
            ref={iframeRef}
            title="Aperçu acte"
            className="pointer-events-none origin-top-left border-0 bg-white shadow-lg"
            style={{
              width: DOC_WIDTH,
              height: docHeight,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
            srcDoc={html}
            onLoad={measureIframe}
          />
        </button>
        <p className="mt-2 text-center text-[10px] text-[var(--scorp-muted)]">Cliquer pour agrandir</p>
      </div>

      {jpegUrlsLoadable ? (
        <JpegLightboxModal
          pages={jpegPages!}
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}

      {htmlLightbox ? (
        <div
          className="fixed inset-0 z-[100] flex flex-col bg-black/92 p-4"
          role="dialog"
          aria-modal
          onKeyDown={(e) => {
            if (e.key === "Escape") setHtmlLightbox(false);
          }}
        >
          <div className="flex items-center justify-between text-xs text-white">
            <span>Aperçu de l&apos;acte</span>
            <button type="button" className="rounded px-2 py-1 hover:bg-white/10" onClick={() => setHtmlLightbox(false)}>
              Fermer
            </button>
          </div>
          <div className="mt-4 flex flex-1 justify-center overflow-auto">
            <iframe
              title="Aperçu acte plein écran"
              className="w-full max-w-[920px] border-0 bg-white shadow-2xl"
              style={{ minHeight: Math.max(docHeight, 280), maxHeight: "85vh" }}
              srcDoc={html}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}