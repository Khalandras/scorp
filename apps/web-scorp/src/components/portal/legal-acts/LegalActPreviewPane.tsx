"use client";

import { useEffect, useRef, useState } from "react";

const DOC_WIDTH = 900;

export function LegalActPreviewPane({ html }: { html: string }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [frameHeight, setFrameHeight] = useState(600);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const next = Math.min(1, w / DOC_WIDTH);
      setScale(next);
      setFrameHeight(Math.max(320, Math.ceil(800 * next)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!html) {
    return <p className="p-4 text-sm text-[var(--scorp-muted)]">Aperçu…</p>;
  }

  return (
    <div ref={outerRef} className="w-full overflow-hidden p-2">
      <div
        className="mx-auto origin-top"
        style={{
          width: DOC_WIDTH,
          transform: `scale(${scale})`,
          transformOrigin: "top center",
          height: frameHeight / scale,
        }}
      >
        <iframe title="Aperçu acte" className="w-full bg-white shadow-lg" style={{ height: 800 }} srcDoc={html} />
      </div>
    </div>
  );
}