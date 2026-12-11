"use client";

import { useEffect, useRef, useState } from "react";

const DOC_WIDTH = 900;
const DOC_HEIGHT = 800;

export function LegalActPreviewPane({ html }: { html: string }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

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

  if (!html) {
    return <p className="p-4 text-sm text-[var(--scorp-muted)]">Aperçu…</p>;
  }

  const scaledW = DOC_WIDTH * scale;
  const scaledH = DOC_HEIGHT * scale;

  return (
    <div ref={outerRef} className="w-full overflow-x-hidden overflow-y-auto p-2">
      <div className="mx-auto" style={{ width: scaledW, height: scaledH }}>
        <iframe
          title="Aperçu acte"
          className="origin-top-left border-0 bg-white shadow-lg"
          style={{
            width: DOC_WIDTH,
            height: DOC_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          srcDoc={html}
        />
      </div>
    </div>
  );
}